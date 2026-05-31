import { Sandbox } from "@vercel/sandbox";
import type { RunContext } from "@/lib/repository";
import type { SandboxExecution } from "@/lib/types";

function fallbackExecution(context: RunContext): SandboxExecution {
  const artifactName = `${context.task.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "agent-run"}.md`;

  return {
    sandboxId: "demo-sandbox",
    command: "node -e 'agenthome.demo()'",
    exitCode: 0,
    stderr: "",
    stdout: [
      `Agent: ${context.agent.name}`,
      `Project: ${context.project.name}`,
      `Task: ${context.task.title}`,
      "Plan:",
      "1. Inspect the task context and recent project memory.",
      "2. Produce a scoped handoff artifact in the sandbox.",
      "3. Pause for owner approval before any merge or deploy action.",
    ].join("\n"),
    artifactName,
    artifactUrl: `https://vercel.com/agenthome/artifacts/${artifactName}`,
  };
}

export async function executeAgentSandbox(context: RunContext): Promise<SandboxExecution> {
  if (process.env.AGENTHOME_USE_REAL_SANDBOX !== "true") {
    return fallbackExecution(context);
  }

  let sandbox: Awaited<ReturnType<typeof Sandbox.create>> | null = null;

  try {
    sandbox = await Sandbox.create({
      runtime: "node24",
      timeout: 120_000,
      tags: {
        app: "agenthome",
        project: context.project.name.slice(0, 32),
      },
    });

    const artifactName = `${context.task.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "agent-run"}.md`;
    const script = `
const report = [
  "# AgentHome Handoff",
  "",
  "Project: ${context.project.name.replaceAll('"', '\\"')}",
  "Repository: ${context.project.repository.replaceAll('"', '\\"')}",
  "Task: ${context.task.title.replaceAll('"', '\\"')}",
  "Agent: ${context.agent.name.replaceAll('"', '\\"')}",
  "",
  "## Decision",
  "Prepared a scoped handoff and paused for human approval before mutating production state.",
  "",
  "## Next",
  "Review the artifact, approve if the scope is right, or reject with direction."
].join("\\n");
console.log(report);
`;

    const command = await sandbox.runCommand("node", ["-e", script]);
    const [stdout, stderr] = await Promise.all([command.stdout(), command.stderr()]);

    return {
      sandboxId: sandbox.name,
      command: "node -e <agenthome-handoff>",
      stdout,
      stderr,
      exitCode: command.exitCode,
      artifactName,
      artifactUrl: `https://vercel.com/agenthome/artifacts/${artifactName}`,
    };
  } catch (error) {
    console.error("Vercel Sandbox execution fell back to deterministic demo output", error);
    return fallbackExecution(context);
  } finally {
    await sandbox?.stop().catch((error) => {
      console.error("Failed to stop Vercel Sandbox", error);
    });
  }
}
