import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { processOutput } from "../../utils/agent-session.ts";

const executable = "pnpm";
const args = ["verify"];
export const verificationCommand = [executable, ...args].join(" ");

export type VerificationResult = {
  exitCode: number;
  interrupted: boolean;
  passed: boolean;
  output: string;
};

export async function runVerification(
  pi: ExtensionAPI,
  options: { cwd: string; timeout?: number; signal?: AbortSignal },
): Promise<VerificationResult> {
  const result = await pi.exec(executable, args, options);
  const interrupted = result.killed || result.truncated;
  return {
    exitCode: result.code,
    interrupted,
    passed: result.code === 0 && !interrupted,
    output: processOutput(result),
  };
}

export function formatVerification(result: VerificationResult) {
  let outcome = "passed";
  if (result.interrupted) {
    outcome = "was interrupted";
  } else if (!result.passed) {
    outcome = "failed";
  }
  return `${verificationCommand} ${outcome} (exit ${result.exitCode}).`;
}
