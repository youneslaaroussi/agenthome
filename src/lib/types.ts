export type AgentProvider = "claude-code" | "codex" | "cursor" | "opencode" | "custom";

export type TaskStatus = "queued" | "running" | "blocked" | "completed" | "failed";

export type RunStatus = "queued" | "running" | "waiting_approval" | "completed" | "failed";

export type EventKind =
  | "status"
  | "command"
  | "stdout"
  | "stderr"
  | "tool_call"
  | "artifact"
  | "approval"
  | "summary"
  | "memory"
  | "error";

export type Project = {
  id: string;
  name: string;
  repository: string;
  description: string;
  createdAt: string;
  updatedAt: string;
};

export type Agent = {
  id: string;
  name: string;
  provider: AgentProvider;
  description: string;
  model: string;
  createdAt: string;
};

export type Task = {
  id: string;
  projectId: string;
  agentId: string;
  title: string;
  prompt: string;
  priority: number;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
};

export type AgentRun = {
  id: string;
  taskId: string;
  agentId: string;
  workflowRunId: string | null;
  sandboxId: string | null;
  status: RunStatus;
  summary: string;
  approvalToken: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type RunEvent = {
  id: string;
  runId: string;
  kind: EventKind;
  title: string;
  body: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type Artifact = {
  id: string;
  runId: string;
  name: string;
  type: string;
  url: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type Approval = {
  id: string;
  runId: string;
  token: string;
  prompt: string;
  approved: boolean | null;
  comment: string | null;
  createdAt: string;
  resolvedAt: string | null;
};

export type MemoryChunk = {
  id: string;
  projectId: string;
  runId: string;
  content: string;
  source: string;
  createdAt: string;
};

export type DashboardTask = Task & {
  agentName: string;
  projectName: string;
};

export type DashboardRun = AgentRun & {
  agentName: string;
  taskTitle: string;
  projectName: string;
};

export type DashboardData = {
  mode: "aurora" | "demo";
  generatedAt: string;
  projects: Project[];
  agents: Agent[];
  tasks: DashboardTask[];
  runs: DashboardRun[];
  events: RunEvent[];
  artifacts: Artifact[];
  approvals: Approval[];
  memories: MemoryChunk[];
  metrics: {
    queuedTasks: number;
    activeRuns: number;
    waitingApprovals: number;
    memoryChunks: number;
  };
};

export type CreateTaskInput = {
  projectId: string;
  agentId: string;
  title: string;
  prompt: string;
  priority?: number;
};

export type AppendEventInput = {
  kind: EventKind;
  title: string;
  body?: string;
  metadata?: Record<string, unknown>;
};

export type ApprovalInput = {
  approved: boolean;
  comment?: string;
};

export type SandboxExecution = {
  sandboxId: string | null;
  command: string;
  stdout: string;
  stderr: string;
  exitCode: number;
  artifactName: string;
  artifactUrl: string;
};
