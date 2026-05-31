# AgentHome

AgentHome is a command center for AI agents: task queue, durable run ledger, sandbox output, human approval gates, artifacts, and reusable project memory.

It is built for the H0 hackathon stack:

- Next.js on Vercel for the web app and API routes.
- Vercel Workflow for long-running agent runs and resumable approval hooks.
- Vercel Sandbox for isolated command execution.
- Vercel AI Gateway for run summaries and embeddings.
- Amazon Aurora PostgreSQL with `pgvector` as the primary backend.

The app runs without credentials in deterministic demo mode. Add `DATABASE_URL` to switch the same UI and API to Aurora.

## Local Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

## Aurora Setup

Create an Aurora PostgreSQL database, enable public access only as needed for the demo environment, then set:

```bash
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB?sslmode=require"
```

Run the migration and seed data:

```bash
npm run db:migrate
npm run db:seed
```

The migration creates `projects`, `agents`, `tasks`, `agent_runs`, `run_events`, `approvals`, `artifacts`, and `memory_chunks` with `pgvector` enabled for embeddings.

## Optional Production Integrations

```bash
AI_GATEWAY_API_KEY="..."
AGENTHOME_AI_MODEL="openai/gpt-4o-mini"
AGENTHOME_EMBEDDING_MODEL="openai/text-embedding-3-small"
AGENTHOME_USE_REAL_SANDBOX="true"
VERCEL_TOKEN="..."
VERCEL_TEAM_ID="..."
VERCEL_PROJECT_ID="..."
```

On Vercel, Workflow starts automatically for new runs. Locally, the API uses the inline runner unless `AGENTHOME_FORCE_WORKFLOW=true`.

## Demo Flow

1. Queue a new agent task.
2. Run the task and watch the timeline capture workflow, sandbox, artifact, and approval events.
3. Approve the handoff.
4. See the AI-generated summary and Aurora memory chunk.

## Scripts

```bash
npm run dev
npm run typecheck
npm run lint
npm run build
npm run db:migrate
npm run db:seed
```

Submission notes live in `docs/devpost-submission.md`; the architecture diagram lives in `docs/architecture.md`.
