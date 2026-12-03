/**
 * /implement runs planning, approval, implementation, verification,
 * and independent review in that order.
 *
 * 1. The planner maps settled requirements to files and tests. Product or design
 *    decisions go to /shape. Only implementation prerequisites prompt for input.
 * 2. A human approves the plan. The developer implements it and runs focused checks.
 * 3. The parent runs pnpm verify. A fresh reviewer then inspects the patch.
 * 4. A failed check or review finding allows one correction and another check
 *    and review. A hard limit leaves a Markdown draft with the outstanding work.
 */

import type {
  ExtensionAPI,
  ExtensionCommandContext,
} from "@earendil-works/pi-coding-agent";
import { Type, type Static } from "typebox";
import {
  parseReply,
  requireProcessSuccess,
  runAgent,
} from "../utils/agent-session.ts";
import { readOnlyTools } from "../utils/agent-tools.ts";
import { readRequirements, saveDraft } from "./shared/implementation-brief.ts";
import {
  formatVerification,
  runVerification,
  type VerificationResult,
} from "./shared/verification.ts";

const roleSettings = {
  planner: { tools: readOnlyTools, timeout: 180_000 },
  developer: { tools: `${readOnlyTools},edit,write,bash`, timeout: 600_000 },
  reviewer: { tools: readOnlyTools, timeout: 180_000 },
};
const plannerClarificationSoftLimit = 3;
const plannerClarificationHardLimit = 5;
const developerClarificationSoftLimit = 2;
const developerClarificationHardLimit = 3;
const developerAttemptHardLimit = 2;
const verificationTimeout = 600_000;
const gitTimeout = 30_000;
const deliveryStatusKey = "feature-delivery";

const planText = Type.String({ pattern: "\\S" });
const featurePlan = Type.Object(
  {
    scope: planText,
    changes: Type.Array(planText, { minItems: 1 }),
    acceptanceCriteria: Type.Array(planText, { minItems: 1 }),
    verification: Type.Array(planText, { minItems: 1 }),
    references: Type.Array(planText),
  },
  { additionalProperties: false },
);

const plannerReply = Type.Union([
  Type.Object(
    { status: Type.Literal("ready"), plan: featurePlan },
    { additionalProperties: false },
  ),
  Type.Object(
    {
      status: Type.Union([
        Type.Literal("needs_input"),
        Type.Literal("needs_shaping"),
      ]),
      workingSummary: planText,
      question: planText,
    },
    { additionalProperties: false },
  ),
]);

const developerReply = Type.Union([
  Type.Object(
    {
      status: Type.Union([
        Type.Literal("implemented"),
        Type.Literal("blocked"),
      ]),
      summary: Type.String({ minLength: 1 }),
      changes: Type.Array(planText),
    },
    { additionalProperties: false },
  ),
  Type.Object(
    {
      status: Type.Literal("needs_input"),
      summary: Type.String({ minLength: 1 }),
      changes: Type.Array(planText),
      question: Type.String({ pattern: "\\S" }),
    },
    { additionalProperties: false },
  ),
]);

const reviewReply = Type.Object(
  {
    verdict: Type.Union([
      Type.Literal("pass"),
      Type.Literal("changes_requested"),
      Type.Literal("blocked"),
    ]),
    summary: Type.String({ minLength: 1 }),
    findings: Type.Array(
      Type.Object(
        {
          file: Type.String({ minLength: 1 }),
          line: Type.Integer({ minimum: 1 }),
          description: Type.String({ minLength: 1 }),
        },
        { additionalProperties: false },
      ),
    ),
  },
  { additionalProperties: false },
);

type DeliveryAttempt = {
  developerReplies: Static<typeof developerReply>[];
  verification?: VerificationResult;
  review?: Static<typeof reviewReply>;
};

type DeliveryReport = {
  outcome: "Blocked" | "Canceled" | "Passed";
  summary: string;
  attempts: DeliveryAttempt[];
};

type PlanDecision =
  | { status: "approved"; task: string }
  | { status: "stopped"; outcome: "Blocked" | "Canceled"; summary: string };

function clarificationBudget(
  used: number,
  softLimit: number,
  hardLimit: number,
) {
  return `Clarifications across this stage: soft limit ${softLimit}, hard limit ${hardLimit}, used ${used}. Read the project and previous answers first. Exceed the soft limit only for an unresolved execution prerequisite. Report an unresolved blocker even at zero remaining.`;
}

function createReport(
  outcome: DeliveryReport["outcome"],
  summary: string,
): DeliveryReport {
  return {
    outcome,
    summary,
    attempts: [],
  };
}

function formatPlan(plan: Static<typeof featurePlan>) {
  const sections = [
    "### Scope",
    plan.scope.trim(),
    "### Changes",
    plan.changes.map((change) => `- ${change.trim()}`).join("\n"),
    "### Acceptance criteria",
    plan.acceptanceCriteria
      .map((criterion) => `- ${criterion.trim()}`)
      .join("\n"),
    "### Verification",
    plan.verification.map((command) => `- \`${command.trim()}\``).join("\n"),
  ];
  if (plan.references.length > 0) {
    sections.push(
      "### References",
      plan.references.map((reference) => `- ${reference.trim()}`).join("\n"),
    );
  }
  return sections.join("\n\n");
}

function formatFindings(review: Static<typeof reviewReply>) {
  return review.findings.map(
    ({ file, line, description }) => `- \`${file}:${line}\` — ${description}`,
  );
}

function formatReport(report: DeliveryReport) {
  const sections = [`## Feature delivery · ${report.outcome}`];
  if (report.summary) sections.push(report.summary);

  const latest = report.attempts.at(-1);
  const developer = report.attempts
    .flatMap((attempt) => attempt.developerReplies)
    .at(-1);
  if (developer?.changes.length) {
    let title = "### Changes";
    if (report.outcome !== "Passed") title = "### Reported changes";
    sections.push(
      title,
      developer.changes.map((change) => `- ${change.trim()}`).join("\n"),
    );
  }

  const checks: string[] = [];
  if (latest?.verification) {
    checks.push(formatVerification(latest.verification));
  } else {
    const earlier = report.attempts
      .flatMap((attempt) => attempt.verification ?? [])
      .at(-1);
    if (earlier) {
      checks.push(
        `Verification has not run on the latest attempt. Earlier, ${formatVerification(earlier)}`,
      );
    } else {
      checks.push("Verification has not run.");
    }
  }
  if (latest?.review?.verdict === "pass") {
    checks.push("Independent review found no actionable issues.");
  } else if (latest?.review?.verdict === "changes_requested") {
    checks.push("Independent review requested changes.");
  } else if (latest?.review?.verdict === "blocked") {
    checks.push("Independent review needs a decision.");
  }
  sections.push("### Checks", checks.map((check) => `- ${check}`).join("\n"));

  if (latest?.review?.findings.length) {
    sections.push(
      "### Open findings",
      formatFindings(latest.review).join("\n"),
    );
  }

  if (report.attempts.length > 1) {
    const first = report.attempts[0];
    if (first.verification && first.verification.exitCode !== 0) {
      sections.push(
        `Correction attempted after ${formatVerification(first.verification)}`,
      );
    } else if (first.review?.verdict === "changes_requested") {
      sections.push(
        "Correction attempted after independent review requested changes.",
      );
    }
  } else if (report.outcome === "Passed") {
    sections.push("Completed on the first attempt.");
  }

  const verification = latest?.verification;
  if (
    verification?.output &&
    (verification.exitCode !== 0 || verification.interrupted)
  ) {
    const tail = verification.output.split("\n").slice(-5);
    sections.push(
      "### Last verification output",
      tail.map((line) => `    ${line}`).join("\n"),
    );
  }

  return sections.join("\n\n");
}

export default function (pi: ExtensionAPI) {
  async function getWorkingTreeStatus(ctx: ExtensionCommandContext) {
    const status = await pi.exec(
      "git",
      ["status", "--short", "--untracked-files=all"],
      { cwd: ctx.cwd, timeout: gitTimeout },
    );
    requireProcessSuccess("Collecting the working tree status", status);
    return status.stdout.trimEnd();
  }

  async function getWorkingTreeChanges(ctx: ExtensionCommandContext) {
    ctx.ui.setStatus(
      deliveryStatusKey,
      "Feature delivery: collecting changes...",
    );
    const patch = await pi.exec(
      "git",
      ["diff", "--no-ext-diff", "HEAD", "--"],
      { cwd: ctx.cwd, timeout: gitTimeout },
    );
    requireProcessSuccess("Collecting the patch", patch);
    const status = await getWorkingTreeStatus(ctx);
    return `## Working tree status\n${status}\n\n## Patch\n${patch.stdout}`;
  }

  async function askForClarification(
    ctx: ExtensionCommandContext,
    role: "planner" | "developer",
    question: string,
  ) {
    ctx.ui.setStatus(
      deliveryStatusKey,
      "Feature delivery: awaiting clarification",
    );
    ctx.ui.notify(question, "info");
    const answer = await ctx.ui.input(`Answer the ${role}'s question`);
    return answer?.trim();
  }

  async function runRole(
    ctx: ExtensionCommandContext,
    role: keyof typeof roleSettings,
    prompt: string,
  ) {
    return runAgent(pi, ctx.cwd, role, roleSettings[role], prompt);
  }

  async function planFeature(
    ctx: ExtensionCommandContext,
    task: string,
    used: number,
  ) {
    const status = await getWorkingTreeStatus(ctx);
    const prompt = `${task}\n\n${clarificationBudget(used, plannerClarificationSoftLimit, plannerClarificationHardLimit)}\n\n## Working tree status\n${status || "Clean."}`;
    const output = await runRole(ctx, "planner", prompt);
    return parseReply(plannerReply, output, "planner");
  }

  async function planAndApprove(
    ctx: ExtensionCommandContext,
    requirements: string,
    draftTitle: string,
  ): Promise<PlanDecision> {
    ctx.ui.setStatus(deliveryStatusKey, "Feature delivery: planning...");
    ctx.ui.notify(
      "Feature delivery started. The planner is gathering context...",
      "info",
    );
    let task = `## Requirements\n${requirements}`;
    let round = 0;
    let reply = await planFeature(ctx, task, round);
    while (reply.status !== "ready") {
      const question = reply.question.trim();
      if (
        reply.status === "needs_shaping" ||
        round >= plannerClarificationHardLimit
      ) {
        const path = await saveDraft(
          ctx.cwd,
          draftTitle,
          [
            task,
            `## Working plan\n${reply.workingSummary}`,
            `## Open decision\n${question}`,
          ].join("\n\n"),
        );
        let reason = `Planner clarification limit reached (${plannerClarificationHardLimit}).`;
        if (reply.status === "needs_shaping")
          reason = "Resolve the scope or design decision in /shape.";
        return {
          status: "stopped",
          outcome: "Blocked",
          summary: `${reason}\n\n${question}\n\nDraft saved to \`${path}\`.`,
        };
      }

      const answer = await askForClarification(ctx, "planner", question);
      if (!answer) {
        return {
          status: "stopped",
          outcome: "Canceled",
          summary: `Planning canceled before approval.\n\nOpen question: ${question}`,
        };
      }

      task += `\n\n## Clarification\nQuestion: ${question}\nAnswer: ${answer}`;
      ctx.ui.setStatus(
        deliveryStatusKey,
        "Feature delivery: revising the plan...",
      );
      round++;
      reply = await planFeature(ctx, task, round);
    }

    const plan = formatPlan(reply.plan);
    pi.sendMessage(
      {
        customType: "feature-plan",
        content: `## Plan for approval\n\n${plan}`,
        display: true,
      },
      { triggerTurn: false },
    );

    ctx.ui.setStatus(deliveryStatusKey, "Feature delivery: awaiting approval");
    const approved = await ctx.ui.confirm(
      "Plan approval",
      "Approve and start the developer session?",
    );
    if (!approved) {
      return {
        status: "stopped",
        outcome: "Canceled",
        summary: "Plan approval declined. No developer session started.",
      };
    }

    return {
      status: "approved",
      task: `${task}\n\n## Approved plan\n\n${plan}`,
    };
  }

  async function developFeature(
    ctx: ExtensionCommandContext,
    task: string,
    feedback: string,
    attempt: number,
    clarificationsUsed: number,
  ) {
    ctx.ui.setStatus(
      deliveryStatusKey,
      `Feature delivery: implementing (attempt ${attempt}/${developerAttemptHardLimit})...`,
    );
    const prompt = [
      task,
      feedback,
      clarificationBudget(
        clarificationsUsed,
        developerClarificationSoftLimit,
        developerClarificationHardLimit,
      ),
    ]
      .filter(Boolean)
      .join("\n\n");
    const output = await runRole(ctx, "developer", prompt);
    return parseReply(developerReply, output, "developer");
  }

  async function verifyFeature(ctx: ExtensionCommandContext, attempt: number) {
    ctx.ui.setStatus(
      deliveryStatusKey,
      `Feature delivery: verifying (attempt ${attempt}/${developerAttemptHardLimit})...`,
    );
    return runVerification(pi, { cwd: ctx.cwd, timeout: verificationTimeout });
  }

  async function reviewChanges(
    ctx: ExtensionCommandContext,
    task: string,
    verification: string,
    attempt: number,
  ) {
    const changes = await getWorkingTreeChanges(ctx);

    ctx.ui.setStatus(
      deliveryStatusKey,
      `Feature delivery: reviewing (attempt ${attempt}/${developerAttemptHardLimit})...`,
    );
    const review = parseReply(
      reviewReply,
      await runRole(
        ctx,
        "reviewer",
        [
          task,
          `## Verification\n${verification}`,
          changes,
          "Inspect new files listed in the status that are part of the approved change.",
        ].join("\n\n"),
      ),
      "reviewer",
    );
    if (review.verdict === "pass" && review.findings.length > 0) {
      throw new Error(
        "The reviewer returned a passing verdict with actionable findings.",
      );
    }
    if (
      review.verdict === "changes_requested" &&
      review.findings.length === 0
    ) {
      throw new Error(
        "The reviewer requested changes without providing a finding.",
      );
    }

    return review;
  }

  async function deliverApprovedFeature(
    ctx: ExtensionCommandContext,
    task: string,
    draftTitle: string,
  ): Promise<DeliveryReport> {
    const report = createReport("Blocked", "");
    let developerTask = task;
    async function saveProgress(reason: string) {
      report.summary = reason;
      const path = await saveDraft(
        ctx.cwd,
        draftTitle,
        `${developerTask}\n\n${formatReport(report)}`,
      );
      report.summary += `\n\nDraft saved to \`${path}\`.`;
    }
    try {
      let feedback = "";
      let developerClarifications = 0;
      for (let attempt = 1; attempt <= developerAttemptHardLimit; attempt++) {
        const details: DeliveryAttempt = { developerReplies: [] };
        report.attempts.push(details);
        let implementation = await developFeature(
          ctx,
          developerTask,
          feedback,
          attempt,
          developerClarifications,
        );
        details.developerReplies.push(implementation);
        while (
          implementation.status === "needs_input" &&
          developerClarifications < developerClarificationHardLimit
        ) {
          const question = implementation.question.trim();
          const answer = await askForClarification(ctx, "developer", question);
          if (!answer) {
            report.outcome = "Canceled";
            report.summary =
              "Developer clarification canceled. Existing edits were left in place.";
            return report;
          }

          developerClarifications++;
          developerTask += `\n\n## Clarification within the approved plan\nQuestion: ${question}\nAnswer: ${answer}`;
          const changes = await getWorkingTreeChanges(ctx);
          const resumeContext = [
            feedback,
            `## Work completed before clarification\n${implementation.summary}`,
            changes,
          ]
            .filter(Boolean)
            .join("\n\n");
          implementation = await developFeature(
            ctx,
            developerTask,
            resumeContext,
            attempt,
            developerClarifications,
          );
          details.developerReplies.push(implementation);
        }

        if (implementation.status === "needs_input") {
          await saveProgress(
            `Developer clarification limit reached (${developerClarificationHardLimit}).\n\n${implementation.summary.trim()}\n\nOpen question: ${implementation.question.trim()}`,
          );
          return report;
        }
        if (implementation.status === "blocked") {
          report.summary = implementation.summary.trim();
          return report;
        }

        const verification = await verifyFeature(ctx, attempt);
        details.verification = verification;
        if (verification.interrupted) {
          report.summary = "Verification stopped before the checks completed.";
          return report;
        }
        if (!verification.passed) {
          if (attempt === developerAttemptHardLimit) {
            await saveProgress(
              "Verification still failed after the allowed correction.",
            );
            return report;
          }
          feedback =
            `## Verification failure\n${formatVerification(verification)}\n\n${verification.output}`.trimEnd();
          continue;
        }

        const review = await reviewChanges(
          ctx,
          developerTask,
          formatVerification(verification),
          attempt,
        );
        details.review = review;
        if (review.verdict === "pass") {
          report.outcome = "Passed";
          return report;
        }
        if (review.verdict === "blocked") {
          report.summary = review.summary.trim();
          return report;
        }
        if (attempt === developerAttemptHardLimit) {
          await saveProgress(
            "Review findings remain unresolved after the allowed correction.",
          );
          return report;
        }

        feedback = [
          "## Independent review findings",
          review.summary,
          ...formatFindings(review),
        ].join("\n");
      }
    } catch (error) {
      report.summary = [
        report.summary,
        error instanceof Error ? error.message : String(error),
      ]
        .filter(Boolean)
        .join("\n\n");
    }
    return report;
  }

  function showReport(report: DeliveryReport) {
    pi.sendMessage(
      {
        customType: "feature-delivery-report",
        content: formatReport(report),
        display: true,
        details: report,
      },
      { triggerTurn: false },
    );
  }

  pi.registerCommand("implement", {
    description:
      "Deliver a change from pasted requirements or --brief <path>",
    handler: async (args, ctx) => {
      let report: DeliveryReport;
      try {
        const commandArgs = args.trim();
        let input: Awaited<ReturnType<typeof readRequirements>>;
        if (commandArgs) {
          input = await readRequirements(ctx.cwd, commandArgs);
        } else {
          const text = (
            await ctx.ui.editor("Paste the implementation requirements")
          )?.trim();
          if (!text) return;
          input = { text, title: text };
        }
        const decision = await planAndApprove(ctx, input.text, input.title);
        if (decision.status === "approved") {
          report = await deliverApprovedFeature(
            ctx,
            decision.task,
            input.title,
          );
        } else {
          report = createReport(decision.outcome, decision.summary);
        }
      } catch (error) {
        report = createReport(
          "Blocked",
          error instanceof Error ? error.message : String(error),
        );
      } finally {
        ctx.ui.setStatus(deliveryStatusKey, undefined);
      }

      showReport(report);
    },
  });
}
