import { mkdir, readFile, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { basename, dirname, join } from "node:path";
import { assertRegularPath } from "../../utils/project-path.ts";

export const briefDirectory = "docs/implementation-briefs";
const leadingTicketKey = /^(?:Ticket[ \t]+)?([A-Z][A-Z0-9]*-\d+)\b/i;

/** LDI-123 + "Late carrier updates" gives docs/implementation-briefs/LDI-123-late-carrier-updates.md. */
export function briefPath(description: string, title: string) {
  const ticket =
    leadingTicketKey.exec(description.trimStart())?.[1].toUpperCase() ?? "";
  const trimmedTitle = title.trimStart();
  const titleTicket = leadingTicketKey.exec(trimmedTitle);
  const slugTitle =
    titleTicket && titleTicket[1].toUpperCase() === ticket
      ? trimmedTitle.slice(titleTicket[0].length)
      : trimmedTitle;
  const slug =
    slugTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-/, "")
      .slice(0, 80)
      .replace(/-$/, "") || "feature";
  return { ticket, path: `${briefDirectory}/${ticket || "brief"}-${slug}.md` };
}

/** Drafts are separate from approved briefs accepted by /implement --brief. */
export async function saveDraft(cwd: string, title: string, body: string) {
  const firstLine = title.split("\n")[0];
  const name = basename(briefPath(title, firstLine).path, ".md");
  const path = `${briefDirectory}/drafts/${name}-${randomUUID()}.md`;
  await assertRegularPath(cwd, path);
  await mkdir(join(cwd, dirname(path)), { recursive: true });
  await writeFile(
    join(cwd, path),
    `# Implementation draft\n\nStatus: needs input\n\n${body.trim()}\n`,
    { flag: "wx" },
  );
  return path;
}

export async function readRequirements(cwd: string, args: string) {
  const brief = /^--brief(?:\s+([\s\S]+))?$/.exec(args);
  if (!brief) return { text: args, title: args };

  const path = brief[1]?.trim() ?? "";
  if (
    !/^docs\/implementation-briefs\/[A-Za-z0-9][A-Za-z0-9-]*\.md$/.test(path)
  ) {
    throw new Error(
      `Use --brief with a Markdown file under ${briefDirectory}/.`,
    );
  }
  if (!(await assertRegularPath(cwd, path)))
    throw new Error(`Brief missing: ${path}`);
  const content = (await readFile(join(cwd, path), "utf8")).trim();
  if (!content) throw new Error(`The implementation brief is empty: ${path}`);

  const text = [
    `Approved implementation brief from \`${path}\`.`,
    "Treat its approved decisions and already applied documentation changes as part of this ticket.",
    content,
  ].join("\n\n");
  return { text, title: basename(path, ".md") };
}
