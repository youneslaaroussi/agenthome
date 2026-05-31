# AgentHome Architecture

```mermaid
flowchart LR
  User[Browser / Judge] --> Vercel[Vercel Next.js App]
  Vercel --> API[Next.js Route Handlers]
  API --> Aurora[(Amazon Aurora PostgreSQL + pgvector)]
  API --> Workflow[Vercel Workflow]
  Workflow --> Sandbox[Vercel Sandbox]
  Workflow --> Hook[Approval Hook]
  API --> Hook
  Workflow --> Gateway[Vercel AI Gateway]
  Gateway --> Aurora
  Sandbox --> Aurora
```

## Core Data Model

- `projects`: repositories and product context.
- `agents`: agent identities, provider, and model preference.
- `tasks`: queued work assigned to an agent.
- `agent_runs`: durable execution state, Workflow run id, Sandbox id, summary, and approval token.
- `run_events`: append-only timeline for commands, stdout, tool calls, summaries, errors, and approvals.
- `approvals`: human-in-the-loop approval records.
- `artifacts`: generated handoff files.
- `memory_chunks`: reusable project memory with `vector(1536)` embeddings.

## H0 Stack Fit

AgentHome uses Aurora as the primary backend, not a bolt-on. The UI reads from Aurora, every run writes an event ledger, approvals are stored as auditable records, and summaries become vector-searchable memory for future agents.

Vercel is more than hosting:

- Workflow handles long-running agent state and approval suspension.
- Sandbox runs untrusted command work outside the app runtime.
- AI Gateway normalizes model access for summaries and embeddings.
- Route Handlers expose the product API.

## Deployment Shape

The demo can be deployed as a single Vercel project with one Aurora PostgreSQL connection string. Real Sandbox execution requires Vercel Sandbox credentials and `AGENTHOME_USE_REAL_SANDBOX=true`; otherwise the deterministic sandbox path keeps the product demo stable.
