# How we build (for Abdullah, not read by the agent)

## The loop
1. **Plan a phase** (once per phase, Sonnet is fine): `/plan-phase P1`. Claude writes `docs/dev/backlog/P1/*.md` and stops. Read the list, fix anything, commit it.
2. **Create the issues:** `scripts/seed-issues.sh P1`. Safe to re-run; it skips issues that already exist and creates the labels.
3. **Build one issue per session:**
   - `/clear` first (a fresh session is cheaper than a long one).
   - If the issue has `risk:high`, switch to Opus with `/model`. Otherwise Sonnet.
   - `/work-issue 12`. Claude branches, builds, runs checks, opens a PR and stops.
4. **Review the PR:** CI green, read the diff, try it on your phone if it touches the customer site. **Squash and merge** into `dev`. Then the next issue.
5. When a phase is nearly done, plan the next one. Don't seed everything up front.

## Running locally
`docker compose up -d`, then `npm run dev`: shop at http://localhost:3000, admin at http://localhost:3000/admin. Keep `scripts/dev-cron.sh` running in a second terminal when testing holds.

## Branches
| Branch | What goes in | How |
|---|---|---|
| `issue-<n>-<slug>` | One issue's work | Made by `/work-issue` from `dev` |
| `dev` (default branch) | Finished, reviewed work that passed CI | **Squash and merge** each issue PR |
| `main` | What is live for customers | Release PR from `dev`, **Create a merge commit**, then tag |

Release: `gh pr create --base main --head dev --title "Release v1.0.0"`, wait for CI, merge with **Create a merge commit**, then `gh release create v1.0.0 --target main --generate-notes`.
Urgent fix on the live site: branch from `main`, PR into `main`, then open a PR from `main` into `dev` so `dev` gets the fix too.
Full beginner guide: `dev-handover/GITHUB-GUIDE.md` in the I-BRANDZ folder.

## When something is blocked
Claude comments the question on the issue and adds `agent:blocked`. Decide (in the spec chat if it is a business decision), then **edit the issue body** and add the answer under **Answers:** at the end, because `/work-issue` reads only the body. Remove the label and re-run `/work-issue`.

## When the spec changes
1. Copy the changed files: `cp ~/Desktop/I-BRANDZ/product-spec/*.md docs/spec/` and commit.
2. If a rule in `docs/dev/business-rules.md`, `spec-routing.md` or `open-and-deferred.md` changed, update that line too.
3. `scripts/stale-issues.sh FR-XXX-NNN ...` lists open issues that mention the changed IDs. Edit those issues.

## Running two at once
Only for issues that touch different folders and no schema (for example P3a storefront and P3b stock screens). Use a second worktree: `git worktree add --detach ../ibrandz-p3b origin/dev`, copy `.env.local` into it, then run `claude` there. `/work-issue` makes its own branch.

Rules when two lanes run at once:
- **Merge one PR, then sync the other.** Right after you merge a PR from one lane, run `/sync` in the other lane if it has an open PR. Its PR is now behind `dev` (GitHub blocks it with "not up to date"), and `/sync` merges `dev` in, fixes the safe conflicts (codebase map, lock file, duplicated helpers) and pushes. It stops and asks you if a conflict touches stock, holds, credit, payments, orders, permissions or the schema.
- **No conflict, just behind?** `gh pr update-branch <n>` (or the Update branch button) is enough. Use `/sync` when that reports a conflict.
- **Before each new issue in a lane:** `!git fetch origin && git switch --detach origin/dev`, then `/clear`, then `/work-issue <n>`.
- **Expect small conflicts in `docs/dev/codebase-map.md`.** Every issue fills in its own row, and neighbouring rows touched in two lanes clash. `/sync` resolves these; they are not a sign that something is wrong.
- **Never merge with `--admin`** to skip the "up to date" check.

## Token savers
- `scripts/spec.sh` instead of whole spec files. Short test output (`verify`, `--grep`). Full suites run in CI.
- Keep issue comments short; `/work-issue` reads only the body.
- The design screenshots stay out of the repo. If one UI issue needs one, attach that one image to the issue.
- `scripts/dev-cron.sh` in a second terminal so holds expire while you test.
