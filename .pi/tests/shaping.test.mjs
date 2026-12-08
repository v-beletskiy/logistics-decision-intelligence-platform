import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import test from "node:test";
import { promisify } from "node:util";
import implement from "../extensions/implement.ts";
import shape from "../extensions/shape.ts";
import verify from "../extensions/verify.ts";

const exec = promisify(execFile);
const specPath = "docs/domain/tactical-design/shipment.md";
const adrPath = "docs/architecture/adrs/core-platform/0099-shipment-events.md";
const briefPath = "docs/implementation-briefs/LDI-123-late-carrier-updates.md";
const existing = "# Shipment\n\nCancellation is terminal.\n\nLocal note.\n";
const updated = existing + "\nRecord a late carrier update without reopening the shipment.\n";
const ticket = "LDI-123 Handle late carrier updates after shipment cancellation";
const outcome = "Keep the shipment canceled when a carrier update arrives late.";
const decision = "Record the late update without reopening the shipment.";

function ready(documents = []) {
  return {
    status: "ready",
    brief: {
      title: "Late carrier updates",
      outcome,
      owningContext: "Operational Workspace",
      outOfScope: ["Changes to carrier contracts."],
      decisions: [decision],
      acceptanceScenarios: ["A late update leaves the shipment canceled."],
      references: [specPath, "docs/architecture/c4/level-3-core-platform.c4"],
      verification: ["pnpm --filter @logistics-decision-intelligence/core-platform test", "pnpm verify"],
      documents,
    },
  };
}

function question(label, followUpTo = null) {
  return { question: label, recommendation: "Use the existing design.", tradeOff: "Keep one owner.", followUpTo };
}

async function fixture(t) {
  const cwd = await mkdtemp(join(tmpdir(), "pi-shaping-test-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  await exec("git", ["init", "--quiet"], { cwd });
  await mkdir(join(cwd, dirname(specPath)), { recursive: true });
  await writeFile(join(cwd, specPath), existing);
  await exec("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "--allow-empty", "-qm", "Fixture"], { cwd });
  return cwd;
}

async function readDraft(cwd) {
  const directory = "docs/implementation-briefs/drafts";
  const files = await readdir(join(cwd, directory));
  assert.equal(files.length, 1);
  const path = join(directory, files[0]);
  return { path, content: await readFile(join(cwd, path), "utf8") };
}

function harness(cwd, replies, controls = {}) {
  const commands = new Map();
  const messages = [];
  const notifications = [];
  const prompts = [];
  const calls = [];
  const api = {
    registerCommand: (name, { handler }) => commands.set(name, handler),
    sendMessage: ({ content }) => messages.push(content),
    async exec(program, args, options) {
      calls.push([program, args]);
      if (program === "pi") {
        assert.ok(args.includes("--no-session"));
        const role = basename(args[args.indexOf("--append-system-prompt") + 1], ".md");
        if (role === "shaper") {
          assert.equal(args[args.indexOf("--tools") + 1], "read,grep,find,ls");
        }
        prompts.push({ role, text: args.at(-1) });
        if (controls.execAgent) return controls.execAgent(options);
        const reply = replies.shift();
        assert.ok(reply, `Unexpected ${role} session`);
        return { code: 0, stdout: JSON.stringify(reply), stderr: "" };
      }
      if (program === "pnpm") {
        if (args[0] === "verify") return controls.verify();
        assert.deepEqual(args, ["c4:export"]);
        return controls.exportC4();
      }
      assert.equal(program, "git");
      try {
        return { code: 0, ...await exec(program, args, options) };
      } catch (error) {
        if (typeof error.code !== "number") throw error;
        return { code: error.code, stdout: error.stdout, stderr: error.stderr };
      }
    },
  };
  const ctx = {
    cwd,
    ui: {
      notify: (message) => notifications.push(message),
      setStatus() {},
      confirm: controls.confirm ?? (async () => true),
      input: controls.input ?? (async () => undefined),
      select: controls.select ?? (async (_, options) => options[0]),
      editor: controls.editor ?? (async () => undefined),
    },
  };
  shape(api);
  implement(api);
  return { commands, ctx, messages, notifications, prompts, calls };
}

test("reports a shaper timeout separately from external termination", async (t) => {
  const cwd = await fixture(t);
  for (const killed of [true, false]) {
    const run = harness(cwd, [], {
      execAgent: ({ timeout }) => {
        assert.equal(timeout, 600_000);
        return { code: 143, killed, truncated: false, stdout: "", stderr: "Request was aborted" };
      },
      select: async () => assert.fail("A stopped shaper must not ask for approval"),
    });

    await run.commands.get("shape")(ticket, run.ctx);
    const message = killed
      ? "The shaper session timed out after 600 seconds."
      : "The shaper session failed (exit 143).";
    assert.deepEqual(run.notifications, [`${message}\nRequest was aborted`]);
    assert.deepEqual(run.messages, [`## Ticket text\n\n${ticket}`]);
    await assert.rejects(readFile(join(cwd, briefPath), "utf8"), { code: "ENOENT" });
  }
});

test("accepts follow-up instructions during questions and revises the brief before saving", async (t) => {
  const cwd = await fixture(t);
  const addFollowUp = "Add follow-up instructions";
  const interviewInstructions = "Keep manual carrier updates in scope.\nUse the existing tenant boundary.";
  const reviewInstructions = "Add an acceptance scenario for duplicate carrier updates.";
  const revisedDocs = `${updated}\nRecord duplicate carrier updates only once.\n`;
  const revised = ready([{ path: specPath, summary: "Document duplicate updates.", content: revisedDocs }]);
  revised.brief.acceptanceScenarios.push("A duplicate carrier update produces one record.");
  const actions = ["One at a time", addFollowUp, addFollowUp, addFollowUp, "Approve and save brief"];
  const edits = [interviewInstructions, undefined, reviewInstructions];
  const run = harness(cwd, [
    { status: "needs_input", workingSummary: outcome, questions: [question("Which owner?")] },
    { status: "needs_input", workingSummary: outcome, questions: [question("Which updates?")] },
    ready([{ path: specPath, summary: "Document late updates.", content: updated }]),
    revised,
  ], {
    select: async (_, options) => {
      const action = actions.shift();
      assert.ok(options.includes(action));
      assert.equal(await readFile(join(cwd, specPath), "utf8"), existing);
      await assert.rejects(readFile(join(cwd, briefPath), "utf8"), { code: "ENOENT" });
      return action;
    },
    input: async (label) => {
      assert.match(label, /Which owner\?/);
      return "Operational Workspace.";
    },
    editor: async (label) => {
      assert.equal(label, addFollowUp);
      return edits.shift();
    },
  });

  await run.commands.get("shape")(ticket, run.ctx);
  assert.deepEqual(run.notifications, []);
  assert.deepEqual(actions, []);
  assert.deepEqual(edits, []);
  assert.equal(run.prompts.length, 4);
  const interviewPrompt = run.prompts[2].text;
  assert.match(interviewPrompt, /Independent questions: soft limit 15, hard limit 20, used 1/);
  assert.match(interviewPrompt, /Previous shaping pass[\s\S]+Which updates\?/);
  assert.ok(interviewPrompt.includes(`## User follow-up instructions\n${interviewInstructions}`));
  const revisionPrompt = run.prompts[3].text;
  assert.match(revisionPrompt, /Previous brief proposal[\s\S]+Document late updates/);
  assert.match(revisionPrompt, /Answer 1\nOperational Workspace\./);
  assert.ok(revisionPrompt.includes(interviewInstructions));
  assert.ok(revisionPrompt.endsWith(`## User follow-up instructions\n${reviewInstructions}`));
  assert.equal(await readFile(join(cwd, specPath), "utf8"), revisedDocs);
  assert.match(await readFile(join(cwd, briefPath), "utf8"), /A duplicate carrier update produces one record/);
});

test("applies the approved docs patch and hands the saved brief to delivery", async (t) => {
  const cwd = await fixture(t);
  const documents = [
    { path: specPath, summary: "Document late updates.", content: updated },
    { path: adrPath, summary: "Record the ownership decision.", content: "# Shipment event ownership\n" },
  ];
  const plan = {
    status: "ready",
    plan: {
      scope: "Operational Workspace and its approved docs",
      changes: ["Implement the cancellation scenarios."],
      acceptanceCriteria: ["The shipment remains canceled."],
      verification: ["pnpm verify"],
      references: [specPath, adrPath],
    },
  };
  const shaped = ready(documents);
  shaped.brief.title = "ldi-123: Late carrier updates";
  const run = harness(cwd, [shaped, plan], {
    confirm: async () => false,
    select: async (_, options) => {
      assert.equal(await readFile(join(cwd, specPath), "utf8"), existing);
      assert.match(run.messages.at(-1), /Documentation patch[\s\S]+\+Record a late/);
      return options[0];
    },
  });

  await run.commands.get("shape")(ticket, run.ctx);
  assert.deepEqual([...run.commands.keys()], ["shape", "implement"]);
  assert.deepEqual(run.notifications, []);
  assert.equal(await readFile(join(cwd, specPath), "utf8"), updated);
  assert.equal(await readFile(join(cwd, adrPath), "utf8"), documents[1].content);
  const brief = await readFile(join(cwd, briefPath), "utf8");
  for (const text of [outcome, decision, documents[0].path, documents[1].path, "core-platform test"]) {
    assert.ok(brief.includes(text));
  }
  assert.doesNotMatch(brief, /pnpm verify/);
  assert.ok(run.messages.at(-1).includes(`/implement --brief ${briefPath}`));

  await run.commands.get("implement")(`--brief ${briefPath}`, run.ctx);
  const prompt = run.prompts.at(-1);
  assert.equal(prompt.role, "planner");
  assert.ok(prompt.text.includes(brief.trim()));
  assert.match(prompt.text, /already applied documentation changes as part of this ticket/);
  assert.match(run.messages.at(-1), /Feature delivery · Canceled/);
});

test("declining approval leaves the documentation and brief untouched", async (t) => {
  const cwd = await fixture(t);
  const run = harness(cwd, [
    ready([{ path: specPath, summary: "Document late updates.", content: updated }]),
  ], { select: async () => "Cancel" });
  await run.commands.get("shape")(ticket, run.ctx);
  assert.equal(await readFile(join(cwd, specPath), "utf8"), existing);
  await assert.rejects(readFile(join(cwd, briefPath), "utf8"), { code: "ENOENT" });
  assert.match(run.notifications.at(-1), /Shaping declined/);
});

test("preserves concurrent documentation edits when an approved patch is stale", async (t) => {
  const cwd = await fixture(t);
  const concurrent = "# Shipment\n\nConcurrent change.\n";
  const run = harness(cwd, [ready([
    { path: specPath, summary: "Document late updates.", content: updated },
    { path: adrPath, summary: "Record the decision.", content: "# Ownership\n" },
  ])], {
    select: async (_, options) => {
      await writeFile(join(cwd, specPath), concurrent);
      return options[0];
    },
  });
  await run.commands.get("shape")(ticket, run.ctx);
  assert.match(run.notifications.at(-1), /Applying the approved documentation patch failed/);
  assert.equal(await readFile(join(cwd, specPath), "utf8"), concurrent);
  await assert.rejects(readFile(join(cwd, adrPath), "utf8"), { code: "ENOENT" });
  await assert.rejects(readFile(join(cwd, briefPath), "utf8"), { code: "ENOENT" });
});

test("offers twenty independent questions and saves the twenty-first as an open decision", async (t) => {
  const cwd = await fixture(t);
  const originals = Array.from({ length: 20 }, (_, i) => question(`Decision ${i + 1}`));
  const run = harness(cwd, [
    { status: "needs_input", workingSummary: outcome, questions: [...originals, question("Decision 21")] },
    { status: "needs_input", workingSummary: outcome, questions: [question("Decision 21")] },
  ], {
    input: async (label) => {
      asked.push(label);
      assert.match(run.messages.at(-1), /Questions currently known/);
      return "Use existing behavior.";
    },
    select: async (title, options) => {
      assert.notEqual(title, "Review the brief");
      return options[0];
    },
  });
  const asked = [];
  await run.commands.get("shape")(ticket, run.ctx);
  assert.equal(asked.length, 20);
  assert.match(run.messages[1], /Questions currently known · 21[\s\S]+Decision 21/);
  assert.match(run.messages.at(-1), /Outside this pass's question limits[\s\S]+Decision 21/);
  assert.match(run.notifications.at(-1), /Draft saved to/);
  const { content, path } = await readDraft(cwd);
  for (const part of [ticket, outcome, "Answer 20", "Use existing behavior.", "Decision 21"]) {
    assert.ok(content.includes(part));
  }
  assert.match(run.prompts[0].text, /Independent questions: soft limit 15, hard limit 20, used 0/);
  assert.match(run.prompts.at(-1).text, /Independent questions: soft limit 15, hard limit 20, used 20/);
  await run.commands.get("implement")(`--brief ${path}`, run.ctx);
  assert.match(run.messages.at(-1), /Use --brief with a Markdown file/);
  await assert.rejects(readFile(join(cwd, briefPath), "utf8"), { code: "ENOENT" });
});

test("passes numbered batch responses to the shaper and saves the ready brief", async (t) => {
  const cwd = await fixture(t);
  const run = harness(cwd, [
    { status: "needs_input", workingSummary: outcome, questions: [question("Which owner?"), question("What outcome?")] },
    { status: "needs_input", workingSummary: outcome, questions: [question("Which tenant?", 1)] },
    ready(),
  ], {
    select: async (title, options) => title === "Review the brief" ? options[0] : "Answer together",
    editor: async (_, template) => {
      if (template.includes("Answer 3")) return "### Answer 3\nUse the shipment tenant.";
      assert.match(template, /Answer 1[\s\S]+Answer 2/);
      return "### Answer 1\nOperational Workspace\n\n### Answer 2\nKeep cancellation terminal.";
    },
  });
  await run.commands.get("shape")(ticket, run.ctx);
  assert.match(run.prompts[1].text, /Answer 1\nOperational Workspace[\s\S]+Answer 2\nKeep cancellation terminal/);
  assert.match(run.prompts[2].text, /Answer 3\nUse the shipment tenant/);
  assert.match(await readFile(join(cwd, briefPath), "utf8"), /Implementation brief|Late carrier updates/);
});

test("stops a batch with unanswered questions before another planner call", async (t) => {
  const cwd = await fixture(t);
  const run = harness(cwd, [
    { status: "needs_input", workingSummary: outcome, questions: [question("Which owner?"), question("What outcome?")] },
  ], {
    select: async (title) => {
      assert.notEqual(title, "Review the brief");
      return "Answer together";
    },
    editor: async () => "### Answer 1\nOperational Workspace\n\n### Answer 2\n",
  });
  await run.commands.get("shape")(ticket, run.ctx);
  assert.equal(run.prompts.length, 1);
  assert.match(run.notifications.at(-1), /unanswered questions/);
  await assert.rejects(readFile(join(cwd, briefPath), "utf8"), { code: "ENOENT" });
});

test("allows three follow-ups for each original question across rounds and batches", async (t) => {
  const cwd = await fixture(t);
  const ask = (...questions) => ({ status: "needs_input", workingSummary: outcome, questions });
  const answers = [];
  const run = harness(cwd, [
    ask(question("Owner?"), question("Scenario?")),
    ask(question("Owner detail A", 1), question("Owner detail B", 1)),
    ask(question("Owner detail C", 1), question("Owner detail D", 1),
      question("Scenario detail A", 2), question("Scenario detail B", 2), question("Scenario detail C", 2)),
    ask(question("Owner detail D", 1), question("Scenario detail D", 2)),
  ], { input: async (label) => { answers.push(label); return "Use the existing design."; } });
  await run.commands.get("shape")(ticket, run.ctx);
  assert.equal(answers.length, 8);
  assert.ok(answers.every((label) => !label.endsWith("detail D")));
  assert.match(run.prompts[0].text, /per original question: soft limit 2, hard limit 3/);
  assert.match(run.prompts.at(-1).text, /Q1 used 3, Q2 used 3/);
  assert.match((await readDraft(cwd)).content, /Remaining decisions[\s\S]+Owner detail D[\s\S]+Scenario detail D/);
});

test("exports changed C4 sources before saving the brief", async (t) => {
  const cwd = await fixture(t);
  const source = "docs/architecture/c4/model.c4";
  const render = "docs/architecture/c4/rendered-diagrams/index.jpg";
  const content = "model { platform = system 'Platform' }\n";
  const run = harness(cwd, [
    ready([{ path: source, summary: "Document Platform.", content }]),
  ], {
    exportC4: async () => {
      assert.equal(await readFile(join(cwd, source), "utf8"), content);
      await assert.rejects(readFile(join(cwd, briefPath), "utf8"), { code: "ENOENT" });
      await mkdir(join(cwd, dirname(render)), { recursive: true });
      await writeFile(join(cwd, render), "generated");
      return { code: 0, stdout: "", stderr: "" };
    },
  });
  await run.commands.get("shape")(ticket, run.ctx);
  assert.equal(await readFile(join(cwd, render), "utf8"), "generated");
  assert.match(await readFile(join(cwd, briefPath), "utf8"), /regenerated by pnpm c4:export/);
});

test("rejects out-of-scope paths and symlink targets before asking for approval", async (t) => {
  const cwd = await fixture(t);
  const linkPath = "docs/domain/tactical-design/linked.md";
  await symlink(join(cwd, specPath), join(cwd, linkPath));
  for (const path of ["apps/core-platform/file.ts", "docs/domain/tactical-design/../outside.md", linkPath]) {
    const run = harness(cwd, [
      ready([{ path, summary: "Edit a file", content: updated }]),
    ], { select: async () => assert.fail("Unsafe patch must not trigger approval") });
    await run.commands.get("shape")(ticket, run.ctx);
    assert.match(run.notifications.at(-1), /outside the shaping documentation scope|regular file in the checkout/);
  }
  assert.equal(await readFile(join(cwd, specPath), "utf8"), existing);
  await assert.rejects(readFile(join(cwd, briefPath), "utf8"), { code: "ENOENT" });
});

test("protects an existing brief and leaves pasted requirements supported", async (t) => {
  const cwd = await fixture(t);
  await mkdir(join(cwd, dirname(briefPath)), { recursive: true });
  await writeFile(join(cwd, briefPath), "Existing approved brief.");
  const run = harness(cwd, [ready(), { status: "needs_input", workingSummary: outcome, question: "Which file?" }]);
  await run.commands.get("shape")(ticket, run.ctx);
  assert.match(run.notifications.at(-1), /brief already exists/);
  assert.equal(await readFile(join(cwd, briefPath), "utf8"), "Existing approved brief.");
  await run.commands.get("implement")("Use the existing behavior.", run.ctx);
  assert.match(run.prompts.at(-1).text, /## Requirements\nUse the existing behavior\./);
});

test("passes multiline editor text as requirements and exits when the editor is canceled", async (t) => {
  const cwd = await fixture(t);
  const requirements = "Update the shipment test.\n\n- Cover late updates.";
  const run = harness(cwd, [
    { status: "needs_input", workingSummary: outcome, question: "Which test file?" },
  ], { editor: async () => requirements });
  await run.commands.get("implement")("", run.ctx);
  assert.ok(run.prompts[0].text.includes(`## Requirements\n${requirements}`));

  const canceled = harness(cwd, []);
  await canceled.commands.get("implement")("", canceled.ctx);
  assert.deepEqual(canceled.calls, []);
});

test("routes a design decision back to shaping without starting an interview", async (t) => {
  const cwd = await fixture(t);
  const run = harness(cwd, [{ status: "needs_shaping", workingSummary: outcome, question: "Who owns late carrier updates?" }], {
    input: async () => assert.fail("This is a shaping decision"),
  });
  await run.commands.get("implement")(ticket, run.ctx);
  assert.match(run.messages.at(-1), /Resolve the scope or design decision in \/shape/);
  assert.match((await readDraft(cwd)).content, /Working plan[\s\S]+Open decision[\s\S]+Who owns/);
});

test("persists planner decisions and the remaining blocker at its hard limit", async (t) => {
  const cwd = await fixture(t);
  const replies = Array.from({ length: 6 }, (_, index) => ({
    status: "needs_input", workingSummary: outcome, question: `Missing prerequisite ${index + 1}?`,
  }));
  const run = harness(cwd, replies, { input: async () => "Use the existing test." });
  await run.commands.get("implement")(ticket, run.ctx);
  assert.match(run.prompts.at(-1).text, /soft limit 3, hard limit 5, used 5/);
  assert.match((await readDraft(cwd)).content, /Use the existing test\.[\s\S]+Missing prerequisite 6/);
  assert.match(run.messages.at(-1), /Planner clarification limit reached/);
});

test("persists developer progress and the open question before verification", async (t) => {
  const cwd = await fixture(t);
  const plan = { status: "ready", plan: { scope: outcome, changes: [decision], acceptanceCriteria: [outcome], verification: ["pnpm verify"], references: [] } };
  const replies = Array.from({ length: 4 }, (_, index) => ({
    status: "needs_input", summary: "Updated the shipment test.", changes: [specPath], question: `Which fixture ${index + 1}?`,
  }));
  const run = harness(cwd, [plan, ...replies], { input: async () => "Use the existing fixture." });
  await run.commands.get("implement")(ticket, run.ctx);
  assert.match(run.prompts.at(-1).text, /soft limit 2, hard limit 3, used 3/);
  assert.match(run.messages.at(-1), /Developer clarification limit reached/);
  const { content } = await readDraft(cwd);
  for (const part of ["Approved plan", "Use the existing fixture.", specPath, "Which fixture 4?", "Verification has not run"]) {
    assert.ok(content.includes(part));
  }
});

test("preserves the final failing verification after the allowed correction", async (t) => {
  const cwd = await fixture(t);
  const plan = { status: "ready", plan: { scope: outcome, changes: [decision], acceptanceCriteria: [outcome], verification: ["pnpm verify"], references: [] } };
  const implemented = { status: "implemented", summary: outcome, changes: [specPath] };
  const run = harness(cwd, [plan, implemented, implemented], {
    verify: () => ({ code: 1, stdout: "", stderr: "Shipment test failed" }),
  });
  await run.commands.get("implement")(ticket, run.ctx);
  assert.match((await readDraft(cwd)).content, /allowed correction[\s\S]+Shipment test failed/);
  assert.deepEqual(run.prompts.map(({ role }) => role), ["planner", "developer", "developer"]);
});

test("the verification command and tool report interrupted checks as failures", async (t) => {
  const cwd = await fixture(t);
  const signal = new globalThis.AbortController().signal;
  const notifications = [];
  const calls = [];
  let command;
  let tool;
  verify({
    registerCommand: (_name, { handler }) => { command = handler; },
    registerTool: ({ execute }) => { tool = execute; },
    exec: async (program, args, options) => {
      calls.push({ program, args, options });
      return { code: 0, stdout: "", stderr: "Output limit reached", killed: false, truncated: true };
    },
  });
  const ctx = { cwd, ui: { notify: (...args) => notifications.push(args) } };
  await command("", ctx);
  const result = await tool("verify", {}, signal, undefined, ctx);
  assert.deepEqual(calls, [
    { program: "pnpm", args: ["verify"], options: { cwd } },
    { program: "pnpm", args: ["verify"], options: { cwd, signal } },
  ]);
  assert.equal(notifications.at(-1)[1], "error");
  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /was interrupted[\s\S]+Output limit reached/);
});
