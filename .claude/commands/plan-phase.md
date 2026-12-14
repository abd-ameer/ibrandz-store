---
description: Write the backlog files for one build phase (no code)
argument-hint: <phase, for example P1>
---
Write backlog files for phase $ARGUMENTS into `docs/dev/backlog/$ARGUMENTS/`. Write no code.

Read only: the $ARGUMENTS row of `docs/dev/phases.md`, `docs/dev/spec-routing.md`, `docs/dev/open-and-deferred.md`, `docs/dev/codebase-map.md`, the entity list in `docs/tech/data-model.md`, and `scripts/spec.sh` output for IDs whose scope you need to check. Don't read whole spec files.

Rules:
- Each issue is about half a day of work: one vertical slice (data, server, UI, tests). Aim for 3 to 7 issues per phase.
- The body holds pointers and IDs, not copied spec text.
- If an issue touches anything in `open-and-deferred.md`, say exactly what to build (from that file) or add the label `agent:blocked`.
- Label `schema` if it needs a migration. `schema` issues depend on each other in a chain, never in parallel.
- Shared setup (test helpers, `vitest.config.ts`, `src/core/env.ts` and `.env.example`, `package.json`, shared UI components, shared server helpers) belongs to exactly one issue: the first one that needs it. Every other issue that needs it lists that issue under **Depends on**. Two issues with no dependency between them must never create the same shared file.
- Label `risk:high` for stock, holds, PayHere, credit codes, refunds and permissions. `needs-human` when a step needs me (tunnel, sandbox payment, real phone). `post-launch` for P9.

File name `NN-slug.md`, exactly this format:

```
title: $ARGUMENTS-NN Short title (FR-XXX-NNN, FR-XXX-NNN)
labels: phase:$ARGUMENTS,risk:high
---
**Goal:** one sentence.

**Spec (v0.28):** `scripts/spec.sh FR-XXX-NNN 11:5.6`

**Scope:**
- what to build

**Not in scope:** what a later issue does, or what is deferred.

**Constraints:** CLAUDE.md invariants that matter most here, open items and what to do about them.

**Touches shared files:** shared files this issue creates or changes (or none). `docs/dev/codebase-map.md` doesn't count.

**Acceptance (tests named with these IDs):**
- [ ] FR-XXX-NNN: short paraphrase of the criterion
- [ ] E2E: FR-XXX-NNN (only if an end-to-end test is needed)

**Depends on:** $ARGUMENTS-01 (or none)

**Human check:** what I check by hand (or none)
```

Then stop and list the files as `key | title | depends on | labels | shared files`, at most 15 lines. Below that, propose **two lanes** for parallel sessions: the issues of each lane in build order, chosen so the two lanes never create or change the same shared file, and name every dependency that crosses lanes. I review them, commit, and run `scripts/seed-issues.sh $ARGUMENTS`.
