import { embedMemory, generateRunSummary } from "@/lib/ai";
import {
  completeRun,
  getEventsForRun,
  getRunContext,
  markRunRunning,
  moveRunToApproval,
  recordSandboxExecution,
  resolveApproval,
} from "@/lib/repository";
import { executeAgentSandbox } from "@/lib/sandbox";
import type { ApprovalInput } from "@/lib/types";

export function approvalTokenForRun(runId: string) {
  return `agenthome:approval:${runId}`;
}

export async function advanceRunToApproval(runId: string) {
  const context = await getRunContext(runId);
  if (context.run.status === "waiting_approval" || context.run.status === "completed" || context.run.status === "failed") {
    return context.run;
  }

  await markRunRunning(runId);
  const freshContext = await getRunContext(runId);
  const execution = await executeAgentSandbox(freshContext);
  await recordSandboxExecution(runId, execution);
  await moveRunToApproval(
    runId,
    approvalTokenForRun(runId),
    `${freshContext.agent.name} prepared ${execution.artifactName}. Approve this handoff before the agent proceeds.`,
  );

  return (await getRunContext(runId)).run;
}

export async function finalizeRunFromApproval(runId: string, input: ApprovalInput) {
  const context = await getRunContext(runId);
  if (context.run.status === "completed" || context.run.status === "failed") {
    return context.run;
  }

  await resolveApproval(runId, input);
  const events = await getEventsForRun(runId);
  const updatedContext = await getRunContext(runId);
  const summary = await generateRunSummary(updatedContext, events, input.approved);
  const memory = [
    `Project: ${updatedContext.project.name}`,
    `Task: ${updatedContext.task.title}`,
    `Agent: ${updatedContext.agent.name}`,
    `Outcome: ${input.approved ? "approved and completed" : "rejected and stopped"}`,
    `Summary: ${summary}`,
  ].join("\n");

  const embedding = await embedMemory(memory);
  await completeRun({
    runId,
    summary,
    memory,
    embedding,
    approved: input.approved,
  });

  return (await getRunContext(runId)).run;
}
