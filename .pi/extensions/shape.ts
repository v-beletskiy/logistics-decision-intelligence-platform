/**
 * /shape turns a pasted ticket into an approved Markdown implementation brief.
 * A read-only agent surfaces decisions first. After bounded clarification,
 * the user approves the brief and exact documentation patch together.
 * Unresolved decisions at a hard limit are saved in an unapproved draft.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type {
  ExtensionAPI,
  ExtensionCommandContext,
} from "@earendil-works/pi-coding-agent";
import { Type, type Static } from "typebox";
import { parseReply, runAgent } from "../utils/agent-session.ts";
import { readOnlyTools } from "../utils/agent-tools.ts";
import {
  briefDirectory,
  briefPath,
  saveDraft,
} from "./shared/implementation-brief.ts";
import { assertRegularPath } from "../utils/project-path.ts";
import { withDocumentPatch } from "./shape/documents.ts";

const shaperSettings = { tools: readOnlyTools, timeout: 600_000 };
const independentQuestionSoftLimit = 15;
const independentQuestionHardLimit = 20;
const followUpsPerQuestionSoftLimit = 2;
const followUpsPerQuestionHardLimit = 3;

const statusKey = "feature-shaping";
const addFollowUp = "Add follow-up instructions";
const approveBrief = "Approve and save brief";

const text = Type.String({ pattern: "\\S" });
const question = Type.Object(
  {
    question: text,
    recommendation: text,
    tradeOff: text,
    followUpTo: Type.Union([Type.Null(), Type.Integer({ minimum: 1 })]),
  },
  { additionalProperties: false },
);
const brief = Type.Object(
  {
    title: text,
    outcome: text,
    owningContext: text,
    outOfScope: Type.Array(text),
    decisions: Type.Array(text),
    acceptanceScenarios: Type.Array(text, { minItems: 1 }),
    references: Type.Array(text),
    verification: Type.Array(text),
    documents: Type.Array(
      Type.Object(
        {
          path: text,
          summary: text,
          content: text,
        },
        { additionalProperties: false },
      ),
    ),
  },
  { additionalProperties: false },
);
const shapeReply = Type.Union([
  Type.Object(
    {
      status: Type.Literal("needs_input"),
      workingSummary: text,
      questions: Type.Array(question, { minItems: 1 }),
    },
    { additionalProperties: false },
  ),
  Type.Object(
    {
      status: Type.Literal("ready"),
      brief,
    },
    { additionalProperties: false },
  ),
]);

type Question = Static<typeof question>;
type NumberedQuestion = Question & { number: number };

function list(items: string[], empty = "None.") {
  return items.map((item) => `- ${item.trim()}`).join("\n") || empty;
}

function formatBrief(
  ticket: string,
  draft: Static<typeof brief>,
  documentPaths: string[],
) {
  const sections = [`# ${draft.title.trim()}`];
  if (ticket) sections.push(`**Ticket** ${ticket}`);
  sections.push(
    "## Outcome",
    draft.outcome.trim(),
    "## Owning context",
    draft.owningContext.trim(),
    "## Out of scope",
    list(draft.outOfScope, "No additional exclusions recorded."),
    "## Approved decisions",
    list(draft.decisions, "Existing design decisions apply."),
    "## Acceptance scenarios",
    list(draft.acceptanceScenarios),
    "## References",
    list(draft.references),
    "## Documentation changes in scope",
    list(documentPaths, "Existing documentation covers the agreed change."),
    "## Focused verification",
    list(
      draft.verification
        .map((check) => check.trim())
        .filter((check) => !/^`?pnpm\s+(?:run\s+)?verify`?$/.test(check)),
      "No additional checks specified.",
    ),
  );
  return sections.join("\n\n") + "\n";
}

function clarificationBudget(asked: NumberedQuestion[]) {
  const independentCount = asked.filter(
    ({ followUpTo }) => followUpTo === null,
  ).length;
  const followUpsUsed = new Map<number, number>();
  for (const { followUpTo } of asked) {
    if (followUpTo !== null) {
      followUpsUsed.set(followUpTo, (followUpsUsed.get(followUpTo) ?? 0) + 1);
    }
  }
  const counts = Array.from(
    followUpsUsed,
    ([parent, count]) => `Q${parent} used ${count}`,
  );
  return [
    `Independent questions: soft limit ${independentQuestionSoftLimit}, hard limit ${independentQuestionHardLimit}, used ${independentCount}.`,
    `Follow-ups per original question: soft limit ${followUpsPerQuestionSoftLimit}, hard limit ${followUpsPerQuestionHardLimit}. Usage: ${counts.join(", ") || "none"}.`,
    "Ask only what repository evidence cannot resolve. Exceed a soft limit only for a consequential blocker. Report open blockers even when a hard limit prevents another question.",
  ].join("\n");
}

function selectQuestions(questions: Question[], asked: NumberedQuestion[]) {
  const selected: NumberedQuestion[] = [];
  const deferred: Question[] = [];

  function canAsk(parent: number | null) {
    const reserved = [...asked, ...selected];
    if (parent === null) {
      return (
        reserved.filter((item) => item.followUpTo === null).length <
        independentQuestionHardLimit
      );
    }
    const original = asked.find((item) => item.number === parent);
    if (!original || original.followUpTo !== null) return false;

    const forParent = reserved.filter((item) => item.followUpTo === parent);
    return forParent.length < followUpsPerQuestionHardLimit;
  }

  for (const item of questions) {
    if (canAsk(item.followUpTo)) {
      selected.push({ ...item, number: asked.length + selected.length + 1 });
    } else {
      deferred.push(item);
    }
  }
  return { selected, deferred };
}

async function answerQuestions(
  ctx: ExtensionCommandContext,
  questions: NumberedQuestion[],
  mode: string,
) {
  if (mode === "Answer together") {
    const template = questions
      .map(({ number }) => `### Answer ${number}\n`)
      .join("\n");
    const answers = await ctx.ui.editor(
      "Answer each numbered question, or write Defer",
      template,
    );
    if (!answers) return undefined;
    const byNumber = new Map<number, string>();
    for (const section of answers.split(/^### Answer /m).slice(1)) {
      const [heading, ...lines] = section.split("\n");
      byNumber.set(Number(heading.trim()), lines.join("\n").trim());
    }
    if (questions.some(({ number }) => !byNumber.get(number))) {
      ctx.ui.notify(
        "Shaping stopped because the batch has unanswered questions. No brief was saved.",
        "warning",
      );
      return undefined;
    }
    return questions
      .map(({ number }) => `### Answer ${number}\n${byNumber.get(number)}`)
      .join("\n\n");
  }

  const answers: string[] = [];
  for (const item of questions) {
    const answer = (
      await ctx.ui.input(`Question ${item.number} · ${item.question}`)
    )?.trim();
    if (!answer) return undefined;
    answers.push(`### Answer ${item.number}\n${answer}`);
  }
  return answers.join("\n\n");
}

async function chooseShapingAction(
  ctx: ExtensionCommandContext,
  title: string,
  actions: string[],
) {
  while (true) {
    const action = await ctx.ui.select(title, [...actions, addFollowUp, "Cancel"]);
    if (action !== addFollowUp) return action;
    const instructions = (await ctx.ui.editor(addFollowUp))?.trim();
    if (instructions) return { instructions };
  }
}

export default function (pi: ExtensionAPI) {
  function show(content: string, customType = statusKey) {
    pi.sendMessage(
      { customType, content, display: true },
      { triggerTurn: false },
    );
  }

  async function shape(ctx: ExtensionCommandContext, description: string) {
    const asked: NumberedQuestion[] = [];
    const history: string[] = [];
    let previousProposal = "";
    let mode = "";

    function recordFollowUp(instructions: string, proposal: string) {
      previousProposal = proposal;
      history.push(`## User follow-up instructions\n${instructions}`);
      show(`## Follow-up instructions\n\n${instructions}`, "feature-shaping-follow-up");
    }

    while (true) {
      ctx.ui.setStatus(
        statusKey,
        "Shaper is reading project files and preparing the brief...",
      );
      const prompt = [
        `## Ticket text\n${description}`,
        clarificationBudget(asked),
        previousProposal,
        ...history,
      ].filter(Boolean).join("\n\n");
      const output = await runAgent(
        pi,
        ctx.cwd,
        "shaper",
        shaperSettings,
        prompt,
      );
      const reply = parseReply(shapeReply, output, "shaper");
      if (reply.status === "ready") {
        const instructions = await reviewBrief(ctx, description, reply.brief);
        if (!instructions) return;
        recordFollowUp(instructions, `## Previous brief proposal\n${output}`);
        continue;
      }

      const { selected, deferred } = selectQuestions(reply.questions, asked);
      const questions = selected
        .map((item) =>
          [
            `**${item.number}. ${item.question}**`,
            `Recommendation: ${item.recommendation}`,
            `Trade-off: ${item.tradeOff}`,
          ].join("\n\n"),
        )
        .join("\n\n");
      const remaining = list(deferred.map(({ question }) => question));
      const sections = [
        `## Questions currently known · ${reply.questions.length}`,
      ];
      if (questions) sections.push(questions);
      if (deferred.length)
        sections.push("### Outside this pass's question limits", remaining);
      show(sections.join("\n\n"));
      if (!selected.length) {
        const path = await saveDraft(
          ctx.cwd,
          description,
          [
            `## Ticket text\n${description}`,
            `## Working brief\n${reply.workingSummary}`,
            ...history,
            "## Remaining decisions",
            ...deferred.map(
              (item) =>
                `- ${item.question}\n  Recommendation: ${item.recommendation}\n  Trade-off: ${item.tradeOff}`,
            ),
          ].join("\n\n"),
        );
        ctx.ui.notify(
          `Shaping paused. Draft saved to ${path}. Resolve the remaining decisions in /shape.`,
          "warning",
        );
        return undefined;
      }

      ctx.ui.setStatus(statusKey, "Feature shaping: awaiting decisions");
      const modes = mode === "Answer together"
        ? ["Answer together", "One at a time"]
        : ["One at a time", "Answer together"];
      const action = await chooseShapingAction(
        ctx,
        "How would you like to continue shaping?",
        selected.length === 1 ? modes.slice(0, 1) : modes,
      );
      if (!action || action === "Cancel") return;
      if (typeof action === "object") {
        recordFollowUp(
          action.instructions,
          [`## Previous shaping pass\n${reply.workingSummary}`, ...sections].join("\n\n"),
        );
        continue;
      }
      mode = action;
      const answers = await answerQuestions(ctx, selected, mode);
      if (!answers) return undefined;
      asked.push(...selected);
      const questionText = selected
        .map(
          ({ number, question, followUpTo }) =>
            `Question ${number} (follow-up to ${followUpTo ?? "none"}): ${question}`,
        )
        .join("\n");
      history.push(
        [
          "## Questions asked",
          questionText,
          "## User answers",
          answers,
          "## Blockers not yet answered",
          remaining,
        ].join("\n\n"),
      );
    }
  }

  async function reviewBrief(
    ctx: ExtensionCommandContext,
    description: string,
    draft: Static<typeof brief>,
  ) {
    const { ticket, path } = briefPath(description, draft.title);
    if (await assertRegularPath(ctx.cwd, path)) {
      throw new Error(
        `The brief already exists at ${path}. Reuse it or move it before saving a new one.`,
      );
    }
    let instructions: string | undefined;
    const applied = await withDocumentPatch(
      pi,
      ctx.cwd,
      draft.documents,
      async (proposal) => {
        const preview = proposal.changed.map(
          ({ path, summary }) => `\`${path}\` — ${summary}`,
        );
        if (proposal.regenerateC4)
          preview.push("Regenerate the C4 views with `pnpm c4:export`.");
        show(
          `## Brief for approval\n\nSave to \`${path}\`\n\n${formatBrief(ticket, draft, preview)}`,
        );
        if (proposal.patch) {
          const diff = proposal.patch
            .trimEnd()
            .split("\n")
            .map((line) => `    ${line}`)
            .join("\n");
          show(`## Documentation patch\n\n${diff}`, "feature-shaping-docs");
        }
        ctx.ui.setStatus(statusKey, "Feature shaping: awaiting approval");
        const action = await chooseShapingAction(ctx, "Review the brief", [approveBrief]);
        if (typeof action === "object") instructions = action.instructions;
        return action === approveBrief;
      },
    );
    if (instructions) return instructions;
    if (!applied) {
      ctx.ui.notify(
        "Shaping declined. No documentation or brief was written.",
        "info",
      );
      return;
    }

    try {
      await mkdir(join(ctx.cwd, briefDirectory), { recursive: true });
      await writeFile(
        join(ctx.cwd, path),
        formatBrief(ticket, draft, applied),
        { flag: "wx" },
      );
    } catch (error) {
      if (!applied.length) throw error;
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(
        `${message}\nThe approved documentation edits were applied. The brief was not saved.`,
        { cause: error },
      );
    }
    show(
      `## Brief saved\n\n\`${path}\`\n\nRun \`/implement --brief ${path}\` when you are ready.`,
    );
  }

  pi.registerCommand("shape", {
    description:
      "Shape pasted ticket text, approve documentation edits, and save an implementation brief",
    handler: async (args, ctx) => {
      try {
        let description = args.trim();
        if (!description) {
          description =
            (await ctx.ui.editor("Paste the ticket description"))?.trim() ?? "";
          if (!description) return;
        }
        show(`## Ticket text\n\n${description}`, "feature-shaping-ticket");
        await shape(ctx, description);
      } catch (error) {
        ctx.ui.notify(error instanceof Error ? error.message : String(error), "error");
      } finally {
        ctx.ui.setStatus(statusKey, undefined);
      }
    },
  });
}
