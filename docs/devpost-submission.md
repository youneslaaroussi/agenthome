# Devpost Submission Draft

## Project Description

AgentHome is a home base for AI agents. It gives a founder or engineering team one dashboard for assigning work, watching agent execution, approving risky handoffs, collecting artifacts, and preserving reusable project memory.

Most agent demos stop at chat. AgentHome treats agents like production workers: every task has durable state, every command has a timeline, every risky action pauses for human approval, and every useful result becomes searchable memory.

## Track

Open Innovation.

## AWS Database Used

Amazon Aurora PostgreSQL with `pgvector`.

Aurora stores the primary product data:

- Projects and agents.
- Task queue.
- Durable run ledger.
- Append-only run events.
- Human approval records.
- Generated artifacts.
- Memory chunks and embeddings.

## Vercel / v0 Usage

The front end is a Next.js app deployed on Vercel. The application architecture uses Vercel Route Handlers, Vercel Workflow, Vercel Sandbox, and Vercel AI Gateway.

## Demo Video Script

1. Show the dashboard with queued tasks, active handoff, agents, artifacts, and Aurora memory.
2. Queue a new task for the builder agent.
3. Run the task and show the timeline filling with workflow, sandbox, command, artifact, and approval events.
4. Approve the handoff.
5. Show the final summary and memory chunk.
6. Explain Aurora PostgreSQL and `pgvector` as the durable system of record.

## Screenshots Needed

- Published Vercel deployment.
- Vercel storage configuration showing the AWS database integration.
- AgentHome dashboard.
- Approval gate state.
- Aurora table or query output showing seeded records.

## Short Pitch

AgentHome is Linear for AI agents: a durable command center where humans assign work, agents execute in sandboxes, approvals pause risky actions, and Aurora becomes the shared memory layer that future agents can trust.
