# First prompt for Claude Code (Milestone 0)

**Status: done 2026-12-02 (PR #1).** M0 was changed mid-session to two apps (CR-012), then back to one app before merge (CR-013). Kept for the record.

Open a terminal in `~/Desktop/I-BRANDZ/ibrandz-store`, run `claude`, switch to Opus with `/model`, and paste everything below the line. After M0, every session uses `/plan-phase` and `/work-issue` instead (see `docs/dev/workflow.md`).

---

You are building the I-BRANDZ online store. `CLAUDE.md` is already loaded; follow it. This session is **Milestone 0 (phase P0) only. Do not build any features.** Work on a branch `m0-foundation` made from `origin/dev`.

Read for this milestone, and nothing else in `docs/spec/`:
- `docs/dev/phases.md`, `docs/dev/business-rules.md`, `docs/dev/open-and-deferred.md`, `docs/dev/codebase-map.md`
- `scripts/spec.sh 09:3 11:3 11:11 01:1 01:4`
- For the data model, list the requirement headings only: `grep -h -E "^### (FR|NFR)-" docs/spec/0[2-8]*.md docs/spec/10-*.md`. Then read with `scripts/spec.sh` only the IDs named in step 3.

## 1. Project setup
- Next.js latest stable (App Router, TypeScript, `src/`), Tailwind CSS, ESLint, Prettier. Prisma with PostgreSQL.
- `docker-compose.yml` with PostgreSQL 16 and Mailpit, matching the values in `.env.example`.
- Environment variables from `.env.local`, checked at start-up: fail clearly if a required one is missing. GA4, Pixel, WhatsApp and `PAYHERE_NOTIFY_URL` are optional.
- Vitest and Playwright, one passing sample test each. Playwright starts the app itself (`webServer`), and test names include requirement IDs so `--grep` works.
- `package.json` scripts: `dev`, `build`, `lint`, `typecheck` (`tsc --noEmit`), `test`, `test:e2e`, `verify`, `db:migrate`, `db:seed`. `verify` runs typecheck, lint and `vitest run --changed origin/dev`, with short output (dot reporter, no colours).
- `.github/workflows/ci.yml` is already in the repo. Make it pass; change it only if you must, and say why.
- Ubuntu and bash. `docker compose`, not `docker-compose`.

## 2. Design foundation
- Geist from `src/app/fonts/` with `next/font/local` as `--font-sans` (keep `OFL.txt`).
- Tokens from `11:11` as CSS variables and in the Tailwind theme, including `#141414` and the champagne accent rule (`11:3.1.1`).
- One plain page with some text and one primary button to show the tokens work. No real pages.

## 3. Technical design for my review (in `docs/tech/`, no feature code beyond the Prisma schema)
- `docs/tech/architecture.md`: folder structure; how the customer site and `/admin` are separated; and **one fixed home for each shared helper** that every later issue must use:
  - `requireRole()` server permission check (FR-ROL-001)
  - `audit()` audit log (FR-ROL-002)
  - `applyStockMovement()`, the only way to change stock: conditional update in a transaction, never below 0, writes the movement (FR-INV-001, FR-INV-002)
  - holds and their release (FR-PAY-006)
  - email adapter (SMTP, Mailpit locally), storage adapter for photos (local disk now, swappable later)
  - cron routes protected by `CRON_SECRET` (list them, and add them to `scripts/dev-cron.sh`)
  - money as whole LKR integers
- `docs/tech/data-model.md` plus a draft `prisma/schema.prisma`: every entity and field, each linked to the requirement IDs it serves. It must support: variants as size x colour without hard-wiring them (FR-CAT-017), stock never below 0 and a movement for every change (FR-INV-001, FR-INV-002), holds (FR-PAY-006), orders with removed lines, flags and refund records (FR-ORD-002, FR-ORD-010, FR-PAY-009), credit codes with balance and holds (FR-CRD-001 to FR-CRD-006), exchanges (FR-RET-001), staff and an audit log (FR-ROL-002). **Also include the P9 data now**, so nothing changes in the schema after launch: alerts and their statuses (FR-MKT-017), subscribers with consent history (FR-MKT-006), and the "purchase event sent" mark on orders (FR-MKT-015). Note any requirement you could not model and why.
- Fill in `docs/dev/codebase-map.md` (at most 60 lines).

## 4. Stop
- `npm run verify`, `npm run test:e2e` and `npm run build`, output through `tail -n 40`.
- Commit `M0: foundation, tokens, technical design (FR-ROL-001, FR-CAT-017, DES-001 to DES-008)`, push, open a PR into `dev` (`gh pr create --base dev`).
- Update `docs/dev/progress.md` (status only).
- Give me a short summary and a list of questions. **Do not plan P1 until I approve the data model.**
