import { z } from "zod";
import { defineHook } from "workflow";

export const agentApprovalHook = defineHook({
  schema: z.object({
    approved: z.boolean(),
    comment: z.string().optional(),
  }),
});

export async function runAgentWorkflow(runId: string) {
  "use workflow";

  await advanceRunToApprovalStep(runId);
  const approval = await agentApprovalHook.create({
    token: approvalTokenForRunValue(runId),
    metadata: { runId, kind: "agent_approval" },
  });
  await finalizeRunFromApprovalStep(runId, approval);
}

function approvalTokenForRunValue(runId: string) {
  return `agenthome:approval:${runId}`;
}

async function advanceRunToApprovalStep(runId: string) {
  "use step";

  const { advanceRunToApproval } = await import("@/lib/runner");
  await advanceRunToApproval(runId);
}

async function finalizeRunFromApprovalStep(
  runId: string,
  approval: { approved: boolean; comment?: string },
) {
  "use step";

  const { finalizeRunFromApproval } = await import("@/lib/runner");
  await finalizeRunFromApproval(runId, approval);
}
