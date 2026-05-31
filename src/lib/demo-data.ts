import type {
  Agent,
  AgentRun,
  Approval,
  Artifact,
  DashboardData,
  DashboardRun,
  DashboardTask,
  MemoryChunk,
  Project,
  RunEvent,
  Task,
} from "@/lib/types";

type DemoStore = {
  projects: Project[];
  agents: Agent[];
  tasks: Task[];
  runs: AgentRun[];
  events: RunEvent[];
  artifacts: Artifact[];
  approvals: Approval[];
  memories: MemoryChunk[];
};

declare global {
  var __agenthomeDemoStore: DemoStore | undefined;
}

const now = new Date("2026-05-31T16:00:00.000Z");

function minutesAgo(minutes: number) {
  return new Date(now.getTime() - minutes * 60_000).toISOString();
}

function demoId(label: string) {
  let hash = 2166136261;
  for (let index = 0; index < label.length; index += 1) {
    hash ^= label.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = Array.from({ length: 12 }, (_, index) => {
    hash ^= index + 0x9e3779b9;
    hash = Math.imul(hash, 16777619);
    return (hash >>> 0).toString(16).padStart(8, "0").slice(0, 1);
  }).join("");
  return `00000000-0000-4000-8000-${suffix}`;
}

function createInitialStore(): DemoStore {
  const project: Project = {
    id: demoId("project1"),
    name: "PocketVM Launch",
    repository: "github.com/youneslaaroussi/pocketvm",
    description: "A mobile orchestration plane for agent-ready workspaces.",
    createdAt: minutesAgo(180),
    updatedAt: minutesAgo(6),
  };

  const agents: Agent[] = [
    {
      id: demoId("agentclaude"),
      name: "Claude Builder",
      provider: "claude-code",
      description: "Ships product slices and asks for approval before risky changes.",
      model: "anthropic/claude-sonnet-4",
      createdAt: minutesAgo(170),
    },
    {
      id: demoId("agentcodex"),
      name: "Codex Reviewer",
      provider: "codex",
      description: "Reviews diffs, verifies tests, and writes release notes.",
      model: "openai/gpt-4o-mini",
      createdAt: minutesAgo(165),
    },
    {
      id: demoId("agentops"),
      name: "Ops Scout",
      provider: "custom",
      description: "Watches deploys, cost, and infrastructure drift.",
      model: "vercel/ai-gateway",
      createdAt: minutesAgo(150),
    },
  ];

  const tasks: Task[] = [
    {
      id: demoId("taskaudit"),
      projectId: project.id,
      agentId: agents[1].id,
      title: "Audit onboarding flow",
      prompt: "Review the current onboarding path and identify the shortest path to a credible demo.",
      priority: 1,
      status: "completed",
      createdAt: minutesAgo(90),
      updatedAt: minutesAgo(46),
    },
    {
      id: demoId("taskship"),
      projectId: project.id,
      agentId: agents[0].id,
      title: "Build phone-first terminal shell",
      prompt: "Create a minimal terminal screen with connection states, keyboard actions, and tmux attach hints.",
      priority: 1,
      status: "blocked",
      createdAt: minutesAgo(45),
      updatedAt: minutesAgo(8),
    },
    {
      id: demoId("taskcost"),
      projectId: project.id,
      agentId: agents[2].id,
      title: "Estimate AWS/Vercel demo costs",
      prompt: "Produce a tiny budget model for Aurora, Vercel Functions, Workflow, Sandbox, and AI Gateway calls.",
      priority: 2,
      status: "queued",
      createdAt: minutesAgo(18),
      updatedAt: minutesAgo(18),
    },
  ];

  const completedRun: AgentRun = {
    id: demoId("runaudit"),
    taskId: tasks[0].id,
    agentId: agents[1].id,
    workflowRunId: "wf_demo_audit",
    sandboxId: "sbx_demo_review",
    status: "completed",
    summary:
      "Codex Reviewer reduced the demo path to three scenes: create a task, watch sandbox output, approve the handoff.",
    approvalToken: null,
    startedAt: minutesAgo(82),
    completedAt: minutesAgo(48),
    createdAt: minutesAgo(84),
    updatedAt: minutesAgo(48),
  };

  const waitingRun: AgentRun = {
    id: demoId("runship"),
    taskId: tasks[1].id,
    agentId: agents[0].id,
    workflowRunId: "wf_demo_ship",
    sandboxId: "sbx_demo_terminal",
    status: "waiting_approval",
    summary: "",
    approvalToken: "agenthome:approval:demo-terminal",
    startedAt: minutesAgo(38),
    completedAt: null,
    createdAt: minutesAgo(40),
    updatedAt: minutesAgo(8),
  };

  const events: RunEvent[] = [
    {
      id: demoId("event001"),
      runId: waitingRun.id,
      kind: "status",
      title: "Workflow started",
      body: "Vercel Workflow opened a durable agent run and selected Claude Builder.",
      metadata: { service: "vercel-workflow" },
      createdAt: minutesAgo(38),
    },
    {
      id: demoId("event002"),
      runId: waitingRun.id,
      kind: "command",
      title: "Sandbox command",
      body: "node scripts/agent-plan.mjs --target terminal-shell",
      metadata: { service: "vercel-sandbox" },
      createdAt: minutesAgo(33),
    },
    {
      id: demoId("event003"),
      runId: waitingRun.id,
      kind: "stdout",
      title: "Plan generated",
      body: "Generated a terminal surface, connection rail, and quick-key accessory row. Approval required before merging.",
      metadata: { lines: 18 },
      createdAt: minutesAgo(19),
    },
    {
      id: demoId("event004"),
      runId: waitingRun.id,
      kind: "approval",
      title: "Waiting on owner",
      body: "Approve the terminal-shell handoff or send the agent back with comments.",
      metadata: { token: waitingRun.approvalToken },
      createdAt: minutesAgo(8),
    },
    {
      id: demoId("event005"),
      runId: completedRun.id,
      kind: "summary",
      title: "Audit complete",
      body: completedRun.summary,
      metadata: { service: "ai-gateway" },
      createdAt: minutesAgo(48),
    },
  ];

  return {
    projects: [project],
    agents,
    tasks,
    runs: [waitingRun, completedRun],
    events,
    artifacts: [
      {
        id: demoId("artifact001"),
        runId: completedRun.id,
        name: "demo-path.md",
        type: "markdown",
        url: "https://vercel.com/agenthome/artifacts/demo-path.md",
        metadata: { source: "sandbox" },
        createdAt: minutesAgo(50),
      },
      {
        id: demoId("artifact002"),
        runId: waitingRun.id,
        name: "terminal-shell.patch",
        type: "patch",
        url: "https://vercel.com/agenthome/artifacts/terminal-shell.patch",
        metadata: { source: "sandbox", risk: "medium" },
        createdAt: minutesAgo(10),
      },
    ],
    approvals: [
      {
        id: demoId("approval01"),
        runId: waitingRun.id,
        token: waitingRun.approvalToken!,
        prompt: "Claude Builder wants to merge the terminal shell patch into the demo branch.",
        approved: null,
        comment: null,
        createdAt: minutesAgo(8),
        resolvedAt: null,
      },
    ],
    memories: [
      {
        id: demoId("memory001"),
        projectId: project.id,
        runId: completedRun.id,
        content: "Judges should see AWS Aurora as the primary memory layer, not as a token storage afterthought.",
        source: "run-summary",
        createdAt: minutesAgo(47),
      },
      {
        id: demoId("memory002"),
        projectId: project.id,
        runId: waitingRun.id,
        content: "Risky agent actions pause on a Vercel Workflow hook and require explicit approval.",
        source: "approval",
        createdAt: minutesAgo(8),
      },
    ],
  };
}

export function getDemoStore() {
  globalThis.__agenthomeDemoStore ??= createInitialStore();
  return globalThis.__agenthomeDemoStore;
}

export function resetDemoStore() {
  globalThis.__agenthomeDemoStore = createInitialStore();
  return globalThis.__agenthomeDemoStore;
}

export function toDashboardData(store: DemoStore, mode: DashboardData["mode"]): DashboardData {
  const projectById = new Map(store.projects.map((project) => [project.id, project]));
  const agentById = new Map(store.agents.map((agent) => [agent.id, agent]));
  const taskById = new Map(store.tasks.map((task) => [task.id, task]));

  const tasks: DashboardTask[] = store.tasks
    .map((task) => ({
      ...task,
      agentName: agentById.get(task.agentId)?.name ?? "Unassigned",
      projectName: projectById.get(task.projectId)?.name ?? "Unknown project",
    }))
    .sort((a, b) => a.priority - b.priority || b.createdAt.localeCompare(a.createdAt));

  const runs: DashboardRun[] = store.runs
    .map((run) => {
      const task = taskById.get(run.taskId);
      return {
        ...run,
        agentName: agentById.get(run.agentId)?.name ?? "Unknown agent",
        taskTitle: task?.title ?? "Unknown task",
        projectName: task ? projectById.get(task.projectId)?.name ?? "Unknown project" : "Unknown project",
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    mode,
    generatedAt: new Date().toISOString(),
    projects: store.projects,
    agents: store.agents,
    tasks,
    runs,
    events: [...store.events].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    artifacts: [...store.artifacts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    approvals: [...store.approvals].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    memories: [...store.memories].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    metrics: {
      queuedTasks: store.tasks.filter((task) => task.status === "queued").length,
      activeRuns: store.runs.filter((run) => run.status === "running" || run.status === "queued").length,
      waitingApprovals: store.runs.filter((run) => run.status === "waiting_approval").length,
      memoryChunks: store.memories.length,
    },
  };
}

export function newDemoUuid() {
  if ("randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `00000000-0000-4000-8000-${Math.random().toString(16).slice(2, 14).padEnd(12, "0")}`;
}
