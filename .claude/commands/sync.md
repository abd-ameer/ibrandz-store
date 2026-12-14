---
description: Bring this branch (and its open PR) up to date with dev. Merge only, never force-push
---
The other session merged something into `dev`. Bring this worktree's issue branch up to date. Follow CLAUDE.md throughout. In a merge, "ours" is this branch and "theirs" is `origin/dev`.

1. `git status`. You must be on an `issue-*` branch. If a merge is already in progress (unmerged paths), skip to step 3. If there are uncommitted changes that are not part of a merge, stop and tell me.
2. `git fetch origin && git merge origin/dev`. If it says "Already up to date", reply in one line and stop.
3. List conflicts: `git diff --name-only --diff-filter=U`. Resolve each one:
   - `docs/dev/codebase-map.md`, `docs/dev/progress.md`: keep both sides. Where both sides rewrote neighbouring rows, each row comes from the issue that built that helper (the newer, filled-in version, not the `(P1)` placeholder). No duplicate rows.
   - `docs/spec/**`: never edit by hand. Take dev's: `git checkout --theirs <file>`.
   - `package-lock.json`: `git checkout --theirs package-lock.json && npm install`.
   - The same helper, test setup or config added on both sides: keep dev's, change this branch's code to use it, delete this branch's copy.
   - Anything under `src/core/stock`, `src/core/holds`, `src/core/credit`, `src/core/payhere`, `src/core/orders`, `src/core/auth`, `src/core/audit.ts` or `prisma/`: do not choose. `git merge --abort`, then stop and explain both sides to me in at most 10 lines.
4. No markers left: `grep -rn --exclude-dir=node_modules --exclude-dir=.next -e '^<<<<<<< ' -e '^>>>>>>> ' .` must print nothing.
5. If the merge brought new migrations: `npm run db:deploy`. If it changed `package.json`: `npm install`.
6. `npm run verify 2>&1 | tail -n 40` until it passes. Same failure after 3 fix attempts: stop and report.
7. `git add` the resolved files, `git commit --no-edit`, then `git push` (a normal push; never force).
8. Reply in at most 5 lines: what came in from dev, each conflict and how it was resolved, the verify result. Do not merge the PR.
