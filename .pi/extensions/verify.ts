import { Type } from "typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

import {
  formatVerification,
  runVerification,
  verificationCommand,
  type VerificationResult,
} from "./shared/verification.ts";

function formatResult(result: VerificationResult) {
  const summary = formatVerification(result);
  return result.passed || !result.output ? summary : `${summary}\n${result.output}`;
}

export default function (pi: ExtensionAPI) {
  pi.registerCommand("verify", {
    description: "Run the repository verification checks",
    handler: async (_args, ctx) => {
      ctx.ui.notify(`Running ${verificationCommand}…`, "info");
      const result = await runVerification(pi, { cwd: ctx.cwd });
      ctx.ui.notify(formatResult(result), result.passed ? "info" : "error");
    },
  });

  pi.registerTool({
    name: "verify_project",
    label: "Verify project",
    description:
      `Run ${verificationCommand} after implementation.`,
    parameters: Type.Object({}, { additionalProperties: false }),
    executionMode: "sequential",
    async execute(_id, _params, signal, _onUpdate, ctx) {
      const result = await runVerification(pi, { cwd: ctx.cwd, signal });
      return {
        content: [{ type: "text", text: formatResult(result) }],
        details: { exitCode: result.exitCode },
        isError: !result.passed,
      };
    },
  });
}
