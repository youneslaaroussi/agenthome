import { getDashboardData } from "@/lib/repository";

export const runtime = "nodejs";

export async function GET() {
  const dashboard = await getDashboardData();
  return Response.json(dashboard);
}
