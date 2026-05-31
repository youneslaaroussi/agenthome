import { embed, generateText } from "ai";
import { gateway } from "@ai-sdk/gateway";
import type { RunContext } from "@/lib/repository";
import type { RunEvent } from "@/lib/types";

const DEFAULT_MODEL = "openai/gpt-4o-mini";
const DEFAULT_EMBEDDING_MODEL = "openai/text-embedding-3-small";

function gatewayAvailable() {
  return Boolean(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL);
}

function compactEvents(events: RunEvent[]) {
  return events
    .slice(-8)
    .map((event) => `${event.kind.toUpperCase()}: ${event.title} ${event.body}`.trim())
    .join("\n");
}

function fallbackSummary(context: RunContext, events: RunEvent[], approved: boolean) {
  const lastSignal = events.at(-1)?.body || events.at(-1)?.title || "No recent event payload";
  if (!approved) {
    return `${context.agent.name} stopped ${context.task.title}. Owner rejected the handoff: ${lastSignal}`;
  }

  return `${context.agent.name} completed ${context.task.title} for ${context.project.name}. The run executed in a sandbox, captured the handoff artifact, and stored the decision trail for later agents. Latest signal: ${lastSignal}`;
}

export async function generateRunSummary(context: RunContext, events: RunEvent[], approved: boolean) {
  if (!gatewayAvailable()) {
    return fallbackSummary(context, events, approved);
  }

  try {
    const modelId = process.env.AGENTHOME_AI_MODEL ?? DEFAULT_MODEL;
    const result = await generateText({
      model: gateway(modelId as Parameters<typeof gateway>[0]),
      system:
        "You write concise operational summaries for an agent orchestration dashboard. Mention the outcome, risk, artifact, and next action. Keep it under 55 words.",
      prompt: [
        `Project: ${context.project.name}`,
        `Repository: ${context.project.repository}`,
        `Task: ${context.task.title}`,
        `Agent: ${context.agent.name}`,
        `Approved: ${approved}`,
        "Events:",
        compactEvents(events),
      ].join("\n"),
    });

    return result.text.trim() || fallbackSummary(context, events, approved);
  } catch (error) {
    console.error("AI Gateway summary fell back to deterministic text", error);
    return fallbackSummary(context, events, approved);
  }
}

function deterministicEmbedding(value: string) {
  const vector = new Array<number>(1536);
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  for (let index = 0; index < vector.length; index += 1) {
    hash ^= index + 0x9e3779b9;
    hash = Math.imul(hash, 16777619);
    vector[index] = ((hash >>> 0) / 0xffffffff) * 2 - 1;
  }

  return vector;
}

export async function embedMemory(content: string) {
  if (!gatewayAvailable()) {
    return deterministicEmbedding(content);
  }

  try {
    const modelId = process.env.AGENTHOME_EMBEDDING_MODEL ?? DEFAULT_EMBEDDING_MODEL;
    const result = await embed({
      model: gateway.embeddingModel(modelId as Parameters<typeof gateway.embeddingModel>[0]),
      value: content,
    });
    return result.embedding;
  } catch (error) {
    console.error("AI Gateway embedding fell back to deterministic vector", error);
    return deterministicEmbedding(content);
  }
}
