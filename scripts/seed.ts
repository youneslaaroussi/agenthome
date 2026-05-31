import {
  agents,
  agentRuns,
  approvals,
  artifacts,
  memoryChunks,
  projects,
  runEvents,
  tasks,
} from "../src/db/schema";
import { closeDb, getDb, hasDatabase } from "../src/db/client";

const createdAt = new Date("2026-05-31T16:00:00.000Z");

const ids = {
  project: "11111111-1111-4111-8111-111111111111",
  claude: "22222222-2222-4222-8222-222222222222",
  codex: "33333333-3333-4333-8333-333333333333",
  ops: "44444444-4444-4444-8444-444444444444",
  taskAudit: "55555555-5555-4555-8555-555555555555",
  taskBuild: "66666666-6666-4666-8666-666666666666",
  runBuild: "77777777-7777-4777-8777-777777777777",
  eventStart: "88888888-8888-4888-8888-888888888888",
  eventCommand: "99999999-9999-4999-8999-999999999999",
  eventApproval: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  artifact: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  approval: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  memory: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
};

async function main() {
  if (!hasDatabase()) {
    throw new Error("DATABASE_URL or POSTGRES_URL is required to seed AgentHome.");
  }

  const db = getDb();

  await db
    .insert(projects)
    .values({
      id: ids.project,
      name: "AgentHome Demo",
      repository: "github.com/youneslaaroussi/agenthome",
      description: "A durable command center for AI agents, human approvals, and project memory.",
      createdAt,
      updatedAt: createdAt,
    })
    .onConflictDoNothing();

  await db
    .insert(agents)
    .values([
      {
        id: ids.claude,
        name: "Claude Builder",
        provider: "claude-code",
        description: "Builds scoped product changes and pauses before handoff.",
        model: "anthropic/claude-sonnet-4",
        createdAt,
      },
      {
        id: ids.codex,
        name: "Codex Reviewer",
        provider: "codex",
        description: "Reviews diffs, summarizes risk, and verifies test output.",
        model: "openai/gpt-4o-mini",
        createdAt,
      },
      {
        id: ids.ops,
        name: "Ops Scout",
        provider: "custom",
        description: "Tracks deploy health, cost, and production readiness.",
        model: "vercel/ai-gateway",
        createdAt,
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(tasks)
    .values([
      {
        id: ids.taskAudit,
        projectId: ids.project,
        agentId: ids.codex,
        title: "Audit hackathon fit",
        prompt:
          "Assess how AgentHome uses Vercel, Vercel Workflow, Vercel Sandbox, AI Gateway, and Aurora PostgreSQL.",
        priority: 1,
        status: "completed",
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: ids.taskBuild,
        projectId: ids.project,
        agentId: ids.claude,
        title: "Prepare demo handoff",
        prompt: "Create a concise handoff artifact for the Devpost demo and pause for approval.",
        priority: 1,
        status: "blocked",
        createdAt,
        updatedAt: createdAt,
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(agentRuns)
    .values({
      id: ids.runBuild,
      taskId: ids.taskBuild,
      agentId: ids.claude,
      workflowRunId: "seed-workflow-run",
      sandboxId: "seed-sandbox",
      status: "waiting_approval",
      approvalToken: `agenthome:approval:${ids.runBuild}`,
      startedAt: createdAt,
      createdAt,
      updatedAt: createdAt,
    })
    .onConflictDoNothing();

  await db
    .insert(runEvents)
    .values([
      {
        id: ids.eventStart,
        runId: ids.runBuild,
        kind: "status",
        title: "Workflow started",
        body: "Seeded Vercel Workflow run for the AgentHome demo.",
        metadata: { service: "vercel-workflow" },
        createdAt,
      },
      {
        id: ids.eventCommand,
        runId: ids.runBuild,
        kind: "command",
        title: "Sandbox command",
        body: "node -e <agenthome-handoff>",
        metadata: { service: "vercel-sandbox" },
        createdAt,
      },
      {
        id: ids.eventApproval,
        runId: ids.runBuild,
        kind: "approval",
        title: "Waiting on owner",
        body: "Approve the seeded demo handoff.",
        metadata: { service: "vercel-workflow-hook" },
        createdAt,
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(artifacts)
    .values({
      id: ids.artifact,
      runId: ids.runBuild,
      name: "agenthome-demo-handoff.md",
      type: "markdown",
      url: "https://vercel.com/agenthome/artifacts/agenthome-demo-handoff.md",
      metadata: { source: "seed" },
      createdAt,
    })
    .onConflictDoNothing();

  await db
    .insert(approvals)
    .values({
      id: ids.approval,
      runId: ids.runBuild,
      token: `agenthome:approval:${ids.runBuild}`,
      prompt: "Approve the seeded demo handoff.",
      createdAt,
    })
    .onConflictDoNothing();

  await db
    .insert(memoryChunks)
    .values({
      id: ids.memory,
      projectId: ids.project,
      runId: ids.runBuild,
      content:
        "AgentHome should show Aurora PostgreSQL as project memory, run ledger, approval ledger, and vector search substrate.",
      source: "seed",
      createdAt,
    })
    .onConflictDoNothing();

  console.log("Seeded AgentHome demo data.");
  await closeDb();
}

main().catch(async (error) => {
  console.error(error);
  await closeDb();
  process.exit(1);
});
