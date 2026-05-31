import { z } from "zod";
import { createTask, getDashboardData } from "@/lib/repository";

export const runtime = "nodejs";

const createTaskSchema = z.object({
  projectId: z.uuid(),
  agentId: z.uuid(),
  title: z.string().trim().min(3).max(120),
  prompt: z.string().trim().min(10).max(4000),
  priority: z.number().int().min(1).max(5).optional(),
});

export async function GET() {
  const dashboard = await getDashboardData();
  return Response.json({ tasks: dashboard.tasks });
}

export async function POST(request: Request) {
  const body = await request.json();
  const input = createTaskSchema.parse(body);
  const task = await createTask(input);
  const dashboard = await getDashboardData();

  return Response.json({ task, dashboard }, { status: 201 });
}
