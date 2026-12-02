---
description: Build one GitHub issue end to end (branch, build, verify, PR)
argument-hint: <issue number>
---
Work on GitHub issue #$ARGUMENTS. Follow CLAUDE.md throughout.

1. Read it: `gh issue view $ARGUMENTS --json title,labels,body -q '.title, ([.labels[].name] | join(",")), .body'`. Don't read comments; answers to earlier questions are added to the body under **Answers:**.
   - Labelled `agent:blocked`: stop and tell me why.
   - Labelled `risk:high`: if you are not running on Opus, tell me to switch with `/model` and wait.
   - For every "Depends on" key (like P1-02): `gh issue list --state all --search "<key> in:title" --json number,state`. If any is still open, stop and tell me.
2. Branch from the latest `dev` (works in a second worktree too): `git fetch origin && git switch -c issue-$ARGUMENTS-<short-slug> origin/dev`.
3. Context: read `docs/dev/codebase-map.md`, then run `scripts/spec.sh` with the IDs and sections the issue lists. Read nothing else in `docs/spec/`.
4. Plan in at most 10 lines: files to touch, shared helpers to use, tests to write (named with the requirement IDs). If the plan needs a business decision the spec doesn't make: comment the question on the issue (`gh issue comment`), add the label `agent:blocked`, stop.
5. Build. For stock, holds, payments, credit codes and permissions, write the tests first, against the real local Postgres.
6. Check: `npm run verify 2>&1 | tail -n 40` until it passes. If the issue lists end-to-end checks: `npm run test:e2e -- --grep "<ID>" 2>&1 | tail -n 40`. If the same failure survives 3 fix attempts, stop and report it.
7. If you added a shared route, helper or module, update `docs/dev/codebase-map.md`. Add a line to `docs/dev/progress.md` only for a question or a difference from the spec.
8. Commit with the IDs in the message, push, and open the PR: `gh pr create --base dev --title "<IDs>: <summary>" --body "..."` (always `--base dev`, never `main`). Body: `Closes #$ARGUMENTS`, what changed, which acceptance criteria are tested, differences from the spec, and what I must check by hand (phone, PayHere sandbox).
9. Reply with the PR link and at most 5 lines. Do not merge.
