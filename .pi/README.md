# Project Pi workflows

Start `pi` from the repository root. In an open Pi session, run `/reload` after editing an extension or role prompt. [Pi extension documentation](https://docs.pi.dev/latest/extensions)

| Command | When to use it | Result |
| --- | --- | --- |
| `/shape <ticket text>` | Start working on tickets here. Run `/shape` alone to paste a multiline ticket. | The shaper reads project files, shows questions, and accepts answers and follow-up instructions. On approval, it saves a Markdown implementation brief. |
| `/implement --brief <path>` | Shaping produced an approved brief. For settled requirements, use `/implement <text>` or run `/implement` alone to paste multiline text into an editor. | The planner proposes file-level changes. After approval, the developer implements and runs focused checks. The workflow runs `pnpm verify`, then an independent reviewer checks the diff. A failed check or review finding allows corrections. |
| `/verify` | You want to run the repository checks on demand. | Runs verifications like `pnpm verify` and reports its exit status. |
| `/feature <requirements>` | You want the current Pi agent to handle planning through review in one conversation. | Loads the project’s [implementation skill](skills/implement-feature/SKILL.md). |

## Examples

```text
/shape LDI-123 Decide how Operational Workspace should handle a carrier update that arrives after shipment cancellation.
/implement --brief docs/implementation-briefs/LDI-123-late-carrier-updates.md
/implement Add a README example showing how to run just the Core Platform tests.
/verify
```

A leading ticket key becomes the brief’s filename prefix. Copy the exact `/implement --brief …` command printed by `/shape`. The planner can ask about execution prerequisites such as a staged deletion. If it discovers an open design decision, it saves a draft and directs you back to `/shape`.

Choose **Add follow-up instructions** when the shaper presents questions or previews a brief. Submit your instructions in the editor to start another shaping round with the ticket and your earlier answers. Choose **Approve and save brief** when the proposed brief and documentation changes are ready.

## Clarification limits

| Budget per workflow run | Soft limit | Hard limit |
| --- | ---: | ---: |
| Shaper independent questions | 15 | 20 |
| Shaper follow-ups per original question | 2 | 3 |
| Implementation planner clarifications | 3 | 5 |
| Developer clarifications across both attempts | 2 | 3 |

Agents use the soft limit to guide the interview and may exceed it for a consequential blocker. The workflow enforces each hard limit. Every original shaping question has its own follow-up budget. If a hard limit leaves a blocker, the report points to a draft under `docs/implementation-briefs/drafts/`. Paste the draft and your decision into `/shape` for a design issue. For an execution issue, resolve it and rerun `/implement` with the original brief or updated requirements.
