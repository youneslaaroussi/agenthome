import { z } from "zod";
import { start } from "workflow/api";
import { getDashboardData, setRunWorkflowId, startRun } from "@/lib/repository";
import { advanceRunToApproval } from "@/lib/runner";
import { runAgentWorkflow } from "../../../../workflows/agent-run";

export const runtime = "nodejs";

const startRunSchema = z.object({
  taskId: z.uuid(),
});

function shouldUseWorkflow() {
  return process.env.AGENTHOME_FORCE_WORKFLOW === "true" || Boolean(process.env.VERCEL);
}

export async function POST(request: Request) {
  const body = await request.json();
  const input = startRunSchema.parse(body);
  const run = await startRun(input.taskId);
  let workflowRunId: string | null = null;

  if (shouldUseWorkflow()) {
    try {
      const workflowRun = await start(runAgentWorkflow, [run.id]);
      workflowRunId = workflowRun.runId;
      await setRunWorkflowId(run.id, workflowRun.runId);
    } catch (error) {
      console.error("Workflow start failed; running inline agent path", error);
      await advanceRunToApproval(run.id);
    }
  } else {
    await advanceRunToApproval(run.id);
  }

  const dashboard = await getDashboardData();
  return Response.json({ run, workflowRunId, dashboard }, { status: 201 });
}
