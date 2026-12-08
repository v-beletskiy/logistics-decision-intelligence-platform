import { join } from "node:path";
import type { ExecResult, ExtensionAPI } from "@earendil-works/pi-coding-agent";
import type { Static, TSchema } from "typebox";
import { Value } from "typebox/value";

export function parseReply<T extends TSchema>(
  schema: T,
  output: string,
  role: string,
): Static<T> {
  let reply: unknown;
  try {
    reply = JSON.parse(output);
  } catch {
    throw new Error(
      `The ${role} returned invalid JSON.\n\n${output.slice(-4000)}`,
    );
  }
  if (!Value.Check(schema, reply)) {
    throw new Error(
      `The ${role} reply did not match its contract.\n\n${output.slice(-4000)}`,
    );
  }
  return reply;
}

export function processOutput(result: ExecResult) {
  return [result.stdout, result.stderr].join("\n").trim().slice(-4000);
}

export function requireProcessSuccess(label: string, result: ExecResult) {
  if (result.code !== 0 || result.killed || result.truncated) {
    throw new Error(
      `${label} failed (exit ${result.code}).\n${processOutput(result)}`.trimEnd(),
    );
  }
}

export async function runAgent(
  pi: ExtensionAPI,
  cwd: string,
  role: string,
  settings: { tools: string; timeout: number },
  prompt: string,
) {
  const result = await pi.exec(
    "pi",
    [
      "--print",
      "--no-session",
      "--no-extensions",
      "--no-approve",
      "--tools",
      settings.tools,
      "--append-system-prompt",
      join(cwd, `.pi/agents/${role}.md`),
      "--",
      prompt,
    ],
    { cwd, timeout: settings.timeout },
  );
  const label = `The ${role} session`;
  // This call passes no abort signal, so a Pi-initiated stop without truncation is a timeout.
  if (result.killed && !result.truncated) {
    throw new Error(
      `${label} timed out after ${settings.timeout / 1000} seconds.\n${processOutput(result)}`.trimEnd(),
    );
  }
  requireProcessSuccess(label, result);
  const output = result.stdout.trim();
  if (!output) throw new Error(`The ${role} returned no output.`);
  return output;
}
