import { asc, desc, eq } from "drizzle-orm";
import {
  agents,
  agentRuns,
  approvals,
  artifacts,
  memoryChunks,
  projects,
  runEvents,
  tasks,
  type AgentRow,
  type AgentRunRow,
  type ApprovalRow,
  type ArtifactRow,
  type MemoryChunkRow,
  type ProjectRow,
  type RunEventRow,
  type TaskRow,
} from "@/db/schema";
import { getDb, hasDatabase } from "@/db/client";
import { getDemoStore, newDemoUuid, toDashboardData } from "@/lib/demo-data";
import type {
  Agent,
  AgentRun,
  AppendEventInput,
  Approval,
  ApprovalInput,
  Artifact,
  CreateTaskInput,
  DashboardData,
  MemoryChunk,
  Project,
  RunEvent,
  SandboxExecution,
  Task,
} from "@/lib/types";

export type RunContext = {
  run: AgentRun;
  task: Task;
  agent: Agent;
  project: Project;
};

function serializeDate(value: Date | null | undefined) {
  return value ? value.toISOString() : null;
}

function projectFromRow(row: ProjectRow): Project {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function agentFromRow(row: AgentRow): Agent {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
  };
}

function taskFromRow(row: TaskRow): Task {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function runFromRow(row: AgentRunRow): AgentRun {
  return {
    ...row,
    startedAt: serializeDate(row.startedAt),
    completedAt: serializeDate(row.completedAt),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function eventFromRow(row: RunEventRow): RunEvent {
  return {
    ...row,
    metadata: row.metadata ?? {},
    createdAt: row.createdAt.toISOString(),
  };
}

function artifactFromRow(row: ArtifactRow): Artifact {
  return {
    ...row,
    metadata: row.metadata ?? {},
    createdAt: row.createdAt.toISOString(),
  };
}

function approvalFromRow(row: ApprovalRow): Approval {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    resolvedAt: serializeDate(row.resolvedAt),
  };
}

function memoryFromRow(row: MemoryChunkRow): MemoryChunk {
  return {
    id: row.id,
    projectId: row.projectId,
    runId: row.runId,
    content: row.content,
    source: row.source,
    createdAt: row.createdAt.toISOString(),
  };
}

async function withDatabase<T>(operation: () => Promise<T>, fallback: () => T | Promise<T>): Promise<T> {
  if (!hasDatabase()) {
    return fallback();
  }

  try {
    return await operation();
  } catch (error) {
    console.error("AgentHome database operation fell back to demo mode", error);
    return fallback();
  }
}

async function getDatabaseDashboard(): Promise<DashboardData> {
  const db = getDb();
  const [
    projectRows,
    agentRows,
    taskRows,
    runRows,
    eventRows,
    artifactRows,
    approvalRows,
    memoryRows,
  ] = await Promise.all([
    db.select().from(projects).orderBy(desc(projects.updatedAt)),
    db.select().from(agents).orderBy(asc(agents.name)),
    db.select().from(tasks).orderBy(asc(tasks.priority), desc(tasks.createdAt)),
    db.select().from(agentRuns).orderBy(desc(agentRuns.createdAt)),
    db.select().from(runEvents).orderBy(desc(runEvents.createdAt)).limit(60),
    db.select().from(artifacts).orderBy(desc(artifacts.createdAt)).limit(20),
    db.select().from(approvals).orderBy(desc(approvals.createdAt)).limit(20),
    db.select().from(memoryChunks).orderBy(desc(memoryChunks.createdAt)).limit(24),
  ]);

  return toDashboardData(
    {
      projects: projectRows.map(projectFromRow),
      agents: agentRows.map(agentFromRow),
      tasks: taskRows.map(taskFromRow),
      runs: runRows.map(runFromRow),
      events: eventRows.map(eventFromRow),
      artifacts: artifactRows.map(artifactFromRow),
      approvals: approvalRows.map(approvalFromRow),
      memories: memoryRows.map(memoryFromRow),
    },
    "aurora",
  );
}

export async function getDashboardData(): Promise<DashboardData> {
  return withDatabase(getDatabaseDashboard, () => toDashboardData(getDemoStore(), "demo"));
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  return withDatabase(
    async () => {
      const [created] = await getDb()
        .insert(tasks)
        .values({
          projectId: input.projectId,
          agentId: input.agentId,
          title: input.title,
          prompt: input.prompt,
          priority: input.priority ?? 2,
          status: "queued",
        })
        .returning();

      return taskFromRow(created);
    },
    () => {
      const store = getDemoStore();
      const createdAt = new Date().toISOString();
      const task: Task = {
        id: newDemoUuid(),
        projectId: input.projectId,
        agentId: input.agentId,
        title: input.title,
        prompt: input.prompt,
        priority: input.priority ?? 2,
        status: "queued",
        createdAt,
        updatedAt: createdAt,
      };

      store.tasks.unshift(task);
      return task;
    },
  );
}

export async function startRun(taskId: string): Promise<AgentRun> {
  return withDatabase(
    async () => {
      const db = getDb();
      const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
      if (!task) {
        throw new Error(`Task ${taskId} was not found`);
      }

      const [run] = await db
        .insert(agentRuns)
        .values({
          taskId: task.id,
          agentId: task.agentId,
          status: "queued",
        })
        .returning();

      await db.update(tasks).set({ status: "running", updatedAt: new Date() }).where(eq(tasks.id, taskId));

      await db.insert(runEvents).values({
        runId: run.id,
        kind: "status",
        title: "Run queued",
        body: "AgentHome accepted the task and queued a durable agent run.",
        metadata: { service: "agenthome-api" },
      });

      return runFromRow(run);
    },
    () => {
      const store = getDemoStore();
      const task = store.tasks.find((item) => item.id === taskId);
      if (!task) {
        throw new Error(`Task ${taskId} was not found`);
      }

      const now = new Date().toISOString();
      task.status = "running";
      task.updatedAt = now;

      const run: AgentRun = {
        id: newDemoUuid(),
        taskId: task.id,
        agentId: task.agentId,
        workflowRunId: null,
        sandboxId: null,
        status: "queued",
        summary: "",
        approvalToken: null,
        startedAt: null,
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      };

      store.runs.unshift(run);
      store.events.unshift({
        id: newDemoUuid(),
        runId: run.id,
        kind: "status",
        title: "Run queued",
        body: "AgentHome accepted the task and queued a durable agent run.",
        metadata: { service: "agenthome-api" },
        createdAt: now,
      });
      return run;
    },
  );
}

export async function setRunWorkflowId(runId: string, workflowRunId: string): Promise<void> {
  return withDatabase(
    async () => {
      await getDb()
        .update(agentRuns)
        .set({ workflowRunId, updatedAt: new Date() })
        .where(eq(agentRuns.id, runId));
    },
    () => {
      const run = getDemoStore().runs.find((item) => item.id === runId);
      if (run) {
        run.workflowRunId = workflowRunId;
        run.updatedAt = new Date().toISOString();
      }
    },
  );
}

export async function markRunRunning(runId: string): Promise<void> {
  return withDatabase(
    async () => {
      const db = getDb();
      const [run] = await db.select().from(agentRuns).where(eq(agentRuns.id, runId)).limit(1);
      if (!run) {
        throw new Error(`Run ${runId} was not found`);
      }

      const now = new Date();
      await db
        .update(agentRuns)
        .set({ status: "running", startedAt: run.startedAt ?? now, updatedAt: now })
        .where(eq(agentRuns.id, runId));
      await db.update(tasks).set({ status: "running", updatedAt: now }).where(eq(tasks.id, run.taskId));
      await db.insert(runEvents).values({
        runId,
        kind: "status",
        title: "Workflow started",
        body: "Vercel Workflow claimed the run and opened the agent workspace.",
        metadata: { service: "vercel-workflow" },
      });
    },
    () => {
      const store = getDemoStore();
      const run = store.runs.find((item) => item.id === runId);
      const task = run ? store.tasks.find((item) => item.id === run.taskId) : undefined;
      if (!run || !task) {
        throw new Error(`Run ${runId} was not found`);
      }

      const now = new Date().toISOString();
      run.status = "running";
      run.startedAt ??= now;
      run.updatedAt = now;
      task.status = "running";
      task.updatedAt = now;
      store.events.unshift({
        id: newDemoUuid(),
        runId,
        kind: "status",
        title: "Workflow started",
        body: "Vercel Workflow claimed the run and opened the agent workspace.",
        metadata: { service: "vercel-workflow" },
        createdAt: now,
      });
    },
  );
}

export async function appendRunEvent(runId: string, input: AppendEventInput): Promise<RunEvent> {
  return withDatabase(
    async () => {
      const [event] = await getDb()
        .insert(runEvents)
        .values({
          runId,
          kind: input.kind,
          title: input.title,
          body: input.body ?? "",
          metadata: input.metadata ?? {},
        })
        .returning();

      return eventFromRow(event);
    },
    () => {
      const now = new Date().toISOString();
      const event: RunEvent = {
        id: newDemoUuid(),
        runId,
        kind: input.kind,
        title: input.title,
        body: input.body ?? "",
        metadata: input.metadata ?? {},
        createdAt: now,
      };

      getDemoStore().events.unshift(event);
      return event;
    },
  );
}

export async function getRunContext(runId: string): Promise<RunContext> {
  return withDatabase(
    async () => {
      const db = getDb();
      const [runRow] = await db.select().from(agentRuns).where(eq(agentRuns.id, runId)).limit(1);
      if (!runRow) {
        throw new Error(`Run ${runId} was not found`);
      }

      const [taskRow] = await db.select().from(tasks).where(eq(tasks.id, runRow.taskId)).limit(1);
      const [agentRow] = await db.select().from(agents).where(eq(agents.id, runRow.agentId)).limit(1);
      if (!taskRow || !agentRow) {
        throw new Error(`Run ${runId} has missing task or agent data`);
      }

      const [projectRow] = await db.select().from(projects).where(eq(projects.id, taskRow.projectId)).limit(1);
      if (!projectRow) {
        throw new Error(`Project ${taskRow.projectId} was not found`);
      }

      return {
        run: runFromRow(runRow),
        task: taskFromRow(taskRow),
        agent: agentFromRow(agentRow),
        project: projectFromRow(projectRow),
      };
    },
    () => {
      const store = getDemoStore();
      const run = store.runs.find((item) => item.id === runId);
      const task = run ? store.tasks.find((item) => item.id === run.taskId) : undefined;
      const agent = run ? store.agents.find((item) => item.id === run.agentId) : undefined;
      const project = task ? store.projects.find((item) => item.id === task.projectId) : undefined;

      if (!run || !task || !agent || !project) {
        throw new Error(`Run ${runId} was not found`);
      }

      return { run, task, agent, project };
    },
  );
}

export async function recordSandboxExecution(runId: string, execution: SandboxExecution): Promise<void> {
  return withDatabase(
    async () => {
      const db = getDb();
      await db
        .update(agentRuns)
        .set({ sandboxId: execution.sandboxId, updatedAt: new Date() })
        .where(eq(agentRuns.id, runId));

      await db.insert(runEvents).values([
        {
          runId,
          kind: "command",
          title: "Sandbox command",
          body: execution.command,
          metadata: { service: "vercel-sandbox", exitCode: execution.exitCode },
        },
        {
          runId,
          kind: execution.exitCode === 0 ? "stdout" : "stderr",
          title: execution.exitCode === 0 ? "Sandbox output" : "Sandbox error",
          body: execution.exitCode === 0 ? execution.stdout : execution.stderr,
          metadata: { service: "vercel-sandbox" },
        },
        {
          runId,
          kind: "artifact",
          title: "Artifact captured",
          body: execution.artifactName,
          metadata: { url: execution.artifactUrl },
        },
      ]);

      await db.insert(artifacts).values({
        runId,
        name: execution.artifactName,
        type: "markdown",
        url: execution.artifactUrl,
        metadata: { source: "sandbox" },
      });
    },
    () => {
      const store = getDemoStore();
      const now = new Date().toISOString();
      const run = store.runs.find((item) => item.id === runId);
      if (run) {
        run.sandboxId = execution.sandboxId;
        run.updatedAt = now;
      }

      store.events.unshift(
        {
          id: newDemoUuid(),
          runId,
          kind: "artifact",
          title: "Artifact captured",
          body: execution.artifactName,
          metadata: { url: execution.artifactUrl },
          createdAt: now,
        },
        {
          id: newDemoUuid(),
          runId,
          kind: execution.exitCode === 0 ? "stdout" : "stderr",
          title: execution.exitCode === 0 ? "Sandbox output" : "Sandbox error",
          body: execution.exitCode === 0 ? execution.stdout : execution.stderr,
          metadata: { service: "vercel-sandbox" },
          createdAt: now,
        },
        {
          id: newDemoUuid(),
          runId,
          kind: "command",
          title: "Sandbox command",
          body: execution.command,
          metadata: { service: "vercel-sandbox", exitCode: execution.exitCode },
          createdAt: now,
        },
      );

      store.artifacts.unshift({
        id: newDemoUuid(),
        runId,
        name: execution.artifactName,
        type: "markdown",
        url: execution.artifactUrl,
        metadata: { source: "sandbox" },
        createdAt: now,
      });
    },
  );
}

export async function moveRunToApproval(runId: string, token: string, prompt: string): Promise<void> {
  return withDatabase(
    async () => {
      const db = getDb();
      const [existing] = await db.select().from(approvals).where(eq(approvals.token, token)).limit(1);
      const now = new Date();
      await db
        .update(agentRuns)
        .set({ status: "waiting_approval", approvalToken: token, updatedAt: now })
        .where(eq(agentRuns.id, runId));

      const [run] = await db.select().from(agentRuns).where(eq(agentRuns.id, runId)).limit(1);
      if (run) {
        await db.update(tasks).set({ status: "blocked", updatedAt: now }).where(eq(tasks.id, run.taskId));
      }

      if (!existing) {
        await db.insert(approvals).values({ runId, token, prompt });
      }

      await db.insert(runEvents).values({
        runId,
        kind: "approval",
        title: "Waiting on owner",
        body: prompt,
        metadata: { token, service: "vercel-workflow-hook" },
      });
    },
    () => {
      const store = getDemoStore();
      const now = new Date().toISOString();
      const run = store.runs.find((item) => item.id === runId);
      const task = run ? store.tasks.find((item) => item.id === run.taskId) : undefined;
      if (!run || !task) {
        throw new Error(`Run ${runId} was not found`);
      }

      run.status = "waiting_approval";
      run.approvalToken = token;
      run.updatedAt = now;
      task.status = "blocked";
      task.updatedAt = now;

      if (!store.approvals.some((approval) => approval.token === token)) {
        store.approvals.unshift({
          id: newDemoUuid(),
          runId,
          token,
          prompt,
          approved: null,
          comment: null,
          createdAt: now,
          resolvedAt: null,
        });
      }

      store.events.unshift({
        id: newDemoUuid(),
        runId,
        kind: "approval",
        title: "Waiting on owner",
        body: prompt,
        metadata: { token, service: "vercel-workflow-hook" },
        createdAt: now,
      });
    },
  );
}

export async function resolveApproval(runId: string, input: ApprovalInput): Promise<void> {
  return withDatabase(
    async () => {
      const db = getDb();
      const now = new Date();
      const [run] = await db.select().from(agentRuns).where(eq(agentRuns.id, runId)).limit(1);
      if (!run) {
        throw new Error(`Run ${runId} was not found`);
      }

      await db
        .update(approvals)
        .set({ approved: input.approved, comment: input.comment ?? "", resolvedAt: now })
        .where(eq(approvals.runId, runId));

      await db.insert(runEvents).values({
        runId,
        kind: "approval",
        title: input.approved ? "Owner approved" : "Owner rejected",
        body: input.comment ?? "",
        metadata: { approved: input.approved },
      });
    },
    () => {
      const store = getDemoStore();
      const now = new Date().toISOString();
      const approval = store.approvals.find((item) => item.runId === runId && item.approved === null);
      if (approval) {
        approval.approved = input.approved;
        approval.comment = input.comment ?? "";
        approval.resolvedAt = now;
      }

      store.events.unshift({
        id: newDemoUuid(),
        runId,
        kind: "approval",
        title: input.approved ? "Owner approved" : "Owner rejected",
        body: input.comment ?? "",
        metadata: { approved: input.approved },
        createdAt: now,
      });
    },
  );
}

export async function completeRun(params: {
  runId: string;
  summary: string;
  memory: string;
  embedding?: number[];
  approved: boolean;
}): Promise<void> {
  return withDatabase(
    async () => {
      const db = getDb();
      const context = await getRunContext(params.runId);
      const now = new Date();
      await db
        .update(agentRuns)
        .set({
          status: params.approved ? "completed" : "failed",
          summary: params.summary,
          completedAt: now,
          updatedAt: now,
        })
        .where(eq(agentRuns.id, params.runId));
      await db
        .update(tasks)
        .set({ status: params.approved ? "completed" : "failed", updatedAt: now })
        .where(eq(tasks.id, context.task.id));
      await db.insert(runEvents).values({
        runId: params.runId,
        kind: "summary",
        title: params.approved ? "Run complete" : "Run stopped",
        body: params.summary,
        metadata: { service: "ai-gateway", approved: params.approved },
      });
      await db.insert(memoryChunks).values({
        projectId: context.project.id,
        runId: params.runId,
        content: params.memory,
        source: "run-summary",
        embedding: params.embedding,
      });
    },
    async () => {
      const store = getDemoStore();
      const context = await getRunContext(params.runId);
      const now = new Date().toISOString();
      const run = store.runs.find((item) => item.id === params.runId);
      const task = store.tasks.find((item) => item.id === context.task.id);
      if (!run || !task) {
        throw new Error(`Run ${params.runId} was not found`);
      }

      run.status = params.approved ? "completed" : "failed";
      run.summary = params.summary;
      run.completedAt = now;
      run.updatedAt = now;
      task.status = params.approved ? "completed" : "failed";
      task.updatedAt = now;

      store.events.unshift({
        id: newDemoUuid(),
        runId: params.runId,
        kind: "summary",
        title: params.approved ? "Run complete" : "Run stopped",
        body: params.summary,
        metadata: { service: "ai-gateway", approved: params.approved },
        createdAt: now,
      });
      store.memories.unshift({
        id: newDemoUuid(),
        projectId: context.project.id,
        runId: params.runId,
        content: params.memory,
        source: "run-summary",
        createdAt: now,
      });
    },
  );
}

export async function getEventsForRun(runId: string): Promise<RunEvent[]> {
  return withDatabase(
    async () => {
      const rows = await getDb()
        .select()
        .from(runEvents)
        .where(eq(runEvents.runId, runId))
        .orderBy(asc(runEvents.createdAt));
      return rows.map(eventFromRow);
    },
    () =>
      getDemoStore()
        .events.filter((event) => event.runId === runId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  );
}
