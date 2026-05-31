"use client";

import { FormEvent, useMemo, useState } from "react";
import {
  Activity,
  Check,
  CircleAlert,
  Clock3,
  Cpu,
  Database,
  FileText,
  GitBranch,
  Home,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  SquareTerminal,
  X,
} from "lucide-react";
import type { DashboardData, DashboardRun, DashboardTask, RunStatus, TaskStatus } from "@/lib/types";

type Props = {
  initialData: DashboardData;
};

const taskStatusTone: Record<TaskStatus, string> = {
  queued: "border-zinc-300 bg-zinc-50 text-zinc-700",
  running: "border-blue-300 bg-blue-50 text-blue-700",
  blocked: "border-amber-300 bg-amber-50 text-amber-800",
  completed: "border-emerald-300 bg-emerald-50 text-emerald-700",
  failed: "border-rose-300 bg-rose-50 text-rose-700",
};

const runStatusTone: Record<RunStatus, string> = {
  queued: "border-zinc-300 bg-zinc-50 text-zinc-700",
  running: "border-blue-300 bg-blue-50 text-blue-700",
  waiting_approval: "border-amber-300 bg-amber-50 text-amber-800",
  completed: "border-emerald-300 bg-emerald-50 text-emerald-700",
  failed: "border-rose-300 bg-rose-50 text-rose-700",
};

function formatTime(value: string | null) {
  if (!value) {
    return "pending";
  }

  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

function StatusPill({ value, tone }: { value: string; tone: string }) {
  return (
    <span className={`inline-flex h-7 items-center rounded-md border px-2.5 text-xs font-semibold ${tone}`}>
      {value.replace("_", " ")}
    </span>
  );
}

function Metric({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number | string;
  icon: typeof Activity;
}) {
  return (
    <div className="border border-zinc-200 bg-white p-4">
      <div className="flex items-center justify-between text-zinc-500">
        <span className="text-xs font-medium uppercase">{label}</span>
        <Icon className="h-4 w-4" aria-hidden />
      </div>
      <div className="mt-4 font-mono text-3xl font-semibold text-zinc-950">{value}</div>
    </div>
  );
}

function TaskRow({
  task,
  onStart,
  busy,
}: {
  task: DashboardTask;
  onStart: (taskId: string) => void;
  busy: boolean;
}) {
  return (
    <div className="grid gap-3 border-t border-zinc-200 py-4 first:border-t-0 md:grid-cols-[1fr_auto]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-sm font-semibold text-zinc-950">{task.title}</h3>
          <StatusPill value={task.status} tone={taskStatusTone[task.status]} />
        </div>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-zinc-600">{task.prompt}</p>
        <div className="mt-3 flex flex-wrap gap-3 font-mono text-xs text-zinc-500">
          <span>{task.agentName}</span>
          <span>p{task.priority}</span>
          <span>{formatTime(task.createdAt)}</span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => onStart(task.id)}
        disabled={busy || task.status !== "queued"}
        className="inline-flex h-10 items-center justify-center gap-2 border border-zinc-950 bg-zinc-950 px-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:border-zinc-200 disabled:bg-zinc-100 disabled:text-zinc-400"
      >
        <Play className="h-4 w-4" aria-hidden />
        Run
      </button>
    </div>
  );
}

function RunPanel({
  run,
  onApprove,
  onReject,
  busy,
}: {
  run: DashboardRun | undefined;
  onApprove: (runId: string) => void;
  onReject: (runId: string) => void;
  busy: boolean;
}) {
  if (!run) {
    return (
      <section className="border border-zinc-200 bg-white p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
          <SquareTerminal className="h-4 w-4" aria-hidden />
          No active run
        </div>
      </section>
    );
  }

  const awaiting = run.status === "waiting_approval";

  return (
    <section className="border border-zinc-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
            <SquareTerminal className="h-4 w-4" aria-hidden />
            Active handoff
          </div>
          <h2 className="mt-4 text-2xl font-semibold leading-tight text-zinc-950">{run.taskTitle}</h2>
          <p className="mt-2 text-sm leading-6 text-zinc-600">
            {run.agentName} on {run.projectName}
          </p>
        </div>
        <StatusPill value={run.status} tone={runStatusTone[run.status]} />
      </div>

      <div className="mt-6 grid gap-3 font-mono text-xs text-zinc-600 sm:grid-cols-3">
        <div className="border border-zinc-200 p-3">
          <div className="text-zinc-400">workflow</div>
          <div className="mt-2 truncate text-zinc-900">{run.workflowRunId ?? "inline-demo"}</div>
        </div>
        <div className="border border-zinc-200 p-3">
          <div className="text-zinc-400">sandbox</div>
          <div className="mt-2 truncate text-zinc-900">{run.sandboxId ?? "pending"}</div>
        </div>
        <div className="border border-zinc-200 p-3">
          <div className="text-zinc-400">started</div>
          <div className="mt-2 truncate text-zinc-900">{formatTime(run.startedAt)}</div>
        </div>
      </div>

      {run.summary ? <p className="mt-5 border-l-2 border-zinc-950 pl-4 text-sm leading-6 text-zinc-700">{run.summary}</p> : null}

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onApprove(run.id)}
          disabled={busy || !awaiting}
          className="inline-flex h-10 items-center justify-center gap-2 border border-emerald-700 bg-emerald-700 px-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:border-zinc-200 disabled:bg-zinc-100 disabled:text-zinc-400"
        >
          <Check className="h-4 w-4" aria-hidden />
          Approve
        </button>
        <button
          type="button"
          onClick={() => onReject(run.id)}
          disabled={busy || !awaiting}
          className="inline-flex h-10 items-center justify-center gap-2 border border-zinc-300 bg-white px-3 text-sm font-semibold text-zinc-950 disabled:cursor-not-allowed disabled:text-zinc-400"
        >
          <X className="h-4 w-4" aria-hidden />
          Reject
        </button>
      </div>
    </section>
  );
}

export function AgentHomeDashboard({ initialData }: Props) {
  const [data, setData] = useState(initialData);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("Prepare Devpost architecture diagram");
  const [prompt, setPrompt] = useState(
    "Create a clean architecture summary showing Next.js on Vercel, Vercel Workflow, Vercel Sandbox, AI Gateway, and Aurora PostgreSQL with pgvector.",
  );

  const activeRun = useMemo(
    () =>
      data.runs.find((run) => run.status === "waiting_approval") ??
      data.runs.find((run) => run.status === "running" || run.status === "queued") ??
      data.runs[0],
    [data.runs],
  );

  const activeEvents = useMemo(
    () => data.events.filter((event) => event.runId === activeRun?.id).slice(0, 8),
    [activeRun?.id, data.events],
  );

  async function callApi(path: string, init?: RequestInit) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(path, {
        ...init,
        headers: {
          "content-type": "application/json",
          ...(init?.headers ?? {}),
        },
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      const payload = await response.json();
      if (payload.dashboard) {
        setData(payload.dashboard);
      } else {
        const dashboardResponse = await fetch("/api/dashboard");
        setData(await dashboardResponse.json());
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unknown request failure");
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    await callApi("/api/dashboard");
  }

  async function createQueuedTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const projectId = data.projects[0]?.id;
    const agentId = data.agents[0]?.id;
    if (!projectId || !agentId) {
      setError("No project or agent is available.");
      return;
    }

    await callApi("/api/tasks", {
      method: "POST",
      body: JSON.stringify({ projectId, agentId, title, prompt, priority: 1 }),
    });
  }

  return (
    <main className="min-h-screen bg-zinc-100 text-zinc-950">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center border border-zinc-950 bg-zinc-950 text-white">
                <Home className="h-5 w-5" aria-hidden />
              </div>
              <div>
                <h1 className="text-xl font-semibold">AgentHome</h1>
                <p className="text-sm text-zinc-500">A home base for durable AI agent work.</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 items-center border border-zinc-300 bg-white px-3 font-mono text-xs text-zinc-700">
                {data.mode === "aurora" ? "aurora-primary" : "demo-memory"}
              </span>
              <button
                type="button"
                onClick={refresh}
                disabled={busy}
                className="inline-flex h-8 items-center gap-2 border border-zinc-950 bg-white px-3 text-xs font-semibold text-zinc-950 disabled:cursor-wait disabled:text-zinc-400"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} aria-hidden />
                Refresh
              </button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-4">
            <Metric label="Queued" value={data.metrics.queuedTasks} icon={Clock3} />
            <Metric label="Active" value={data.metrics.activeRuns} icon={Activity} />
            <Metric label="Approvals" value={data.metrics.waitingApprovals} icon={ShieldCheck} />
            <Metric label="Memory" value={data.metrics.memoryChunks} icon={Database} />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)] lg:px-8">
        <div className="space-y-5">
          {error ? (
            <div className="flex gap-3 border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span className="line-clamp-3">{error}</span>
            </div>
          ) : null}

          <RunPanel
            run={activeRun}
            onApprove={(runId) =>
              callApi(`/api/runs/${runId}/approve`, {
                method: "POST",
                body: JSON.stringify({ approved: true, comment: "Approved from AgentHome dashboard." }),
              })
            }
            onReject={(runId) =>
              callApi(`/api/runs/${runId}/approve`, {
                method: "POST",
                body: JSON.stringify({ approved: false, comment: "Needs a tighter scope before handoff." }),
              })
            }
            busy={busy}
          />

          <section className="border border-zinc-200 bg-white p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
                <Activity className="h-4 w-4" aria-hidden />
                Run timeline
              </div>
              <span className="font-mono text-xs text-zinc-500">{activeEvents.length} events</span>
            </div>
            <div className="mt-4 divide-y divide-zinc-200">
              {activeEvents.map((event) => (
                <div key={event.id} className="grid gap-2 py-4 sm:grid-cols-[120px_1fr]">
                  <div className="font-mono text-xs text-zinc-500">{formatTime(event.createdAt)}</div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs uppercase text-zinc-500">{event.kind}</span>
                      <h3 className="text-sm font-semibold text-zinc-950">{event.title}</h3>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-zinc-600">{event.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="border border-zinc-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
              <Plus className="h-4 w-4" aria-hidden />
              New agent task
            </div>
            <form onSubmit={createQueuedTask} className="mt-4 grid gap-3">
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="h-11 border border-zinc-300 px-3 text-sm outline-none focus:border-zinc-950"
                placeholder="Task title"
              />
              <textarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                rows={4}
                className="resize-none border border-zinc-300 p-3 text-sm leading-6 outline-none focus:border-zinc-950"
                placeholder="Agent prompt"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-11 items-center justify-center gap-2 border border-zinc-950 bg-zinc-950 px-4 text-sm font-semibold text-white disabled:cursor-wait disabled:border-zinc-200 disabled:bg-zinc-100 disabled:text-zinc-400 sm:w-fit"
              >
                <Plus className="h-4 w-4" aria-hidden />
                Queue task
              </button>
            </form>
          </section>

          <section className="border border-zinc-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
              <Clock3 className="h-4 w-4" aria-hidden />
              Task queue
            </div>
            <div className="mt-4">
              {data.tasks.map((task) => (
                <TaskRow key={task.id} task={task} busy={busy} onStart={(taskId) => callApi("/api/runs", {
                  method: "POST",
                  body: JSON.stringify({ taskId }),
                })} />
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="border border-zinc-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
              <Cpu className="h-4 w-4" aria-hidden />
              Agent roster
            </div>
            <div className="mt-4 space-y-3">
              {data.agents.map((agent) => (
                <div key={agent.id} className="border border-zinc-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-950">{agent.name}</h3>
                      <p className="mt-1 font-mono text-xs text-zinc-500">{agent.provider}</p>
                    </div>
                    <span className="h-2.5 w-2.5 bg-emerald-500" aria-hidden />
                  </div>
                  <p className="mt-3 text-sm leading-6 text-zinc-600">{agent.description}</p>
                  <p className="mt-3 truncate font-mono text-xs text-zinc-500">{agent.model}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="border border-zinc-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
              <Database className="h-4 w-4" aria-hidden />
              Aurora memory
            </div>
            <div className="mt-4 space-y-3">
              {data.memories.slice(0, 5).map((memory) => (
                <div key={memory.id} className="border-l-2 border-zinc-950 pl-3">
                  <p className="text-sm leading-6 text-zinc-700">{memory.content}</p>
                  <p className="mt-2 font-mono text-xs text-zinc-500">{memory.source}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="border border-zinc-200 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
              <FileText className="h-4 w-4" aria-hidden />
              Artifacts
            </div>
            <div className="mt-4 divide-y divide-zinc-200">
              {data.artifacts.map((artifact) => (
                <a key={artifact.id} href={artifact.url} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-zinc-950">{artifact.name}</div>
                    <div className="mt-1 font-mono text-xs text-zinc-500">{artifact.type}</div>
                  </div>
                  <GitBranch className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden />
                </a>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
