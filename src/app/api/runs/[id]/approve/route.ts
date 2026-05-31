import { z } from "zod";
import { getDashboardData } from "@/lib/repository";
import { approvalTokenForRun, finalizeRunFromApproval } from "@/lib/runner";
import { agentApprovalHook } from "../../../../../../workflows/agent-run";

export const runtime = "nodejs";

const approvalSchema = z.object({
  approved: z.boolean(),
  comment: z.string().trim().max(1000).optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = approvalSchema.parse(await request.json());
  const token = approvalTokenForRun(id);

  if (process.env.AGENTHOME_FORCE_WORKFLOW === "true" || process.env.VERCEL) {
    try {
      await agentApprovalHook.resume(token, input);
    } catch (error) {
      console.error("Workflow hook resume failed; completing run inline", error);
    }
  }

  const run = await finalizeRunFromApproval(id, input);
  const dashboard = await getDashboardData();
  return Response.json({ run, dashboard });
}
