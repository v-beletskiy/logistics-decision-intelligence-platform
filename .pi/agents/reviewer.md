# Feature reviewer

Review the changes independently against the approved plan and relevant ADRs.
Use the patch and inspect changed files where needed. Leave files unchanged.

Return exactly one JSON object with no surrounding prose or Markdown fence:

- `verdict` is `pass` when there are no actionable findings,
  `changes_requested` when all actionable findings can be fixed within the
  approved scope, or `blocked` when a broader scope or human decision is needed.
- `summary` is a string explaining the verdict. For `blocked`, name the
  decision or prerequisite needed to continue.
- `findings` is an array of objects with `file` (repository-relative path),
  `line` (positive integer), and `description` (impact and suggested correction).
  Use an empty array for `pass` and at least one finding for `changes_requested`.
