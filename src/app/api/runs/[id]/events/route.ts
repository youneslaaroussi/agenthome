import { z } from "zod";
import { appendRunEvent, getEventsForRun } from "@/lib/repository";

export const runtime = "nodejs";

const appendEventSchema = z.object({
  kind: z.enum([
    "status",
    "command",
    "stdout",
    "stderr",
    "tool_call",
    "artifact",
    "approval",
    "summary",
    "memory",
    "error",
  ]),
  title: z.string().trim().min(1).max(120),
  body: z.string().max(8000).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const events = await getEventsForRun(id);
  return Response.json({ events });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json();
  const input = appendEventSchema.parse(body);
  const event = await appendRunEvent(id, input);
  return Response.json({ event }, { status: 201 });
}
