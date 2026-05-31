CREATE EXTENSION IF NOT EXISTS vector;

CREATE TYPE agent_provider AS ENUM ('claude-code', 'codex', 'cursor', 'opencode', 'custom');
CREATE TYPE task_status AS ENUM ('queued', 'running', 'blocked', 'completed', 'failed');
CREATE TYPE run_status AS ENUM ('queued', 'running', 'waiting_approval', 'completed', 'failed');
CREATE TYPE event_kind AS ENUM ('status', 'command', 'stdout', 'stderr', 'tool_call', 'artifact', 'approval', 'summary', 'memory', 'error');

CREATE TABLE projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  repository text NOT NULL,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  provider agent_provider NOT NULL,
  description text NOT NULL DEFAULT '',
  model text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id),
  agent_id uuid NOT NULL REFERENCES agents(id),
  title text NOT NULL,
  prompt text NOT NULL,
  priority integer NOT NULL DEFAULT 2,
  status task_status NOT NULL DEFAULT 'queued',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE agent_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES tasks(id),
  agent_id uuid NOT NULL REFERENCES agents(id),
  workflow_run_id text,
  sandbox_id text,
  status run_status NOT NULL DEFAULT 'queued',
  summary text NOT NULL DEFAULT '',
  approval_token text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE run_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES agent_runs(id),
  kind event_kind NOT NULL,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE artifacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES agent_runs(id),
  name text NOT NULL,
  type text NOT NULL,
  url text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES agent_runs(id),
  token text NOT NULL UNIQUE,
  prompt text NOT NULL,
  approved boolean,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE TABLE memory_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id),
  run_id uuid NOT NULL REFERENCES agent_runs(id),
  content text NOT NULL,
  source text NOT NULL,
  embedding vector(1536),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX tasks_project_status_idx ON tasks(project_id, status);
CREATE INDEX agent_runs_status_idx ON agent_runs(status);
CREATE INDEX run_events_run_created_idx ON run_events(run_id, created_at);
CREATE INDEX memory_chunks_project_idx ON memory_chunks(project_id);
