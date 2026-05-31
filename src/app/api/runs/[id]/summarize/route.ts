import { getDashboardData } from "@/lib/repository";
import { finalizeRunFromApproval } from "@/lib/runner";

export const runtime = "nodejs";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await finalizeRunFromApproval(id, {
    approved: true,
    comment: "Manual summary requested from the AgentHome dashboard.",
  });
  const dashboard = await getDashboardData();
  return Response.json({ run, dashboard });
}
