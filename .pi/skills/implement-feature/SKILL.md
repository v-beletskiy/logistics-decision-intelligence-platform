---
name: implement-feature
description: Plan, implement, verify, and review a feature in this repository.
---

1. Discover the owning module, relevant ADRs, behavior specs, and nearby tests.
2. Present a plan with acceptance criteria, expected edits, and verification
   commands. End the turn and wait for explicit approval before editing.
3. Implement the approved scope and add tests for the changed behavior.
4. After implementation, call `verify_project` and record the command,
   exit status, and any relevant failure output.

   If verification fails because of the approved change, make one targeted
   correction and call `verify_project` again. If it still fails, the cause
   is outside the approved change, or the fix requires broader scope, stop
   and report the blocker.

   Mark verification as passed only when `verify_project` returns exit
   status 0.
5. Review the diff against the acceptance criteria and repository boundaries.
6. Report what changed, what passed, and what remains unresolved.
