# First prompt for Claude Code

Open a terminal in `~/Desktop/I-BRANDZ/ibrandz-store` (that is `/home/abdullah-ameer/Desktop/I-BRANDZ/ibrandz-store`), run `claude`, and paste everything below the line.

---

You are building the I-BRANDZ online store. Read `CLAUDE.md` first. It has the business context, the rules that apply to every task, and a routing table saying which spec files to read for each task. Only read the spec sections the routing table names. Never edit anything in `docs/spec/`.

The go-live target is around **2026-12-10**, so we work in small milestones. **This session is Milestone 0 only. Do not build any features yet.**

## Milestone 0: foundation and plan

Read for this milestone: `CLAUDE.md`, `docs/spec/09-non-functional.md` §3, `docs/spec/11-design-system.md` §3 and §11, `docs/spec/01-scope-and-roles.md` §1 and §4. Skim the requirement IDs (not the full text) of 02 to 08 and 10 only to plan the data model.

1. **Project setup**
   - Next.js (latest stable, App Router, TypeScript, `src/` folder), Tailwind CSS, ESLint and Prettier.
   - Prisma with PostgreSQL.
   - A `docker-compose.yml` with PostgreSQL 16 and Mailpit (local test inbox for emails).
   - Environment variables loaded from `.env.local` and checked at start-up (fail clearly if one is missing). `.env.example` already lists them.
   - Vitest for unit tests and Playwright for end-to-end tests, each with one passing sample test.
   - Scripts in `package.json`: `dev`, `build`, `lint`, `test`, `test:e2e`, `db:migrate`, `db:seed`.
   - I am on **Ubuntu**. Make every command and script work in bash. Use `docker compose` (the Compose plugin), not `docker-compose`.

2. **Design foundation**
   - Load the Geist font from `src/app/fonts/` with `next/font/local` as `--font-sans` (keep `OFL.txt` next to it).
   - Add the design tokens from `11-design-system.md` §11 as CSS variables and in the Tailwind theme.
   - Make an empty layout that shows the tokens are working (a plain page with some text and one primary button is enough). No real pages yet.

3. **Technical design for my review** (in `docs/tech/`, not code yet beyond the Prisma schema file)
   - `docs/tech/architecture.md`: folder structure, how the customer site and `/admin` are separated, how server-side permission checks work (FR-ROL-001), how timed jobs run as routes protected by `CRON_SECRET` so any host's scheduler can call them, how emails are sent (SMTP, Mailpit locally), how photos are stored (local disk now, behind one interface so cloud storage can be swapped in later), and how money is stored (whole LKR as integers).
   - `docs/tech/data-model.md` plus a draft `prisma/schema.prisma`: every entity and field, each linked to the requirement IDs it serves. It must support: variants as size x colour without hard-wiring them (FR-CAT-017), stock never below 0 and a stock movement record for every change (FR-INV-001, FR-INV-002), holds (FR-PAY-006), orders with removed lines, flags and refund records (FR-ORD-002, FR-ORD-010, FR-PAY-009), credit codes with balance and holds (FR-CRD), exchanges (FR-RET-001), alerts (FR-MKT-017), subscribers with consent history (FR-MKT-006), staff and an audit log (FR-ROL-002). Note any requirement you could not model and why.
   - `docs/dev/plan.md`: the milestones below, broken into tasks with requirement IDs and rough effort, plus anything you think puts the 2026-12-10 date at risk.

4. **Stop.** Run lint, both test suites and a build. Commit on a branch `m0-foundation` with message `M0: foundation, tokens, technical design (FR-ROL-001, FR-CAT-017, DES-001 to DES-008)`. Add an entry to `docs/dev/progress.md`. Then give me a short summary and **a list of questions**. Do not start Milestone 1 until I approve the data model.

## Milestones after this (for the plan only, do not build yet)

| # | Milestone | Main spec sections |
|---|---|---|
| M1 | Catalog data and admin: login, staff invite, products, categories, fits, size charts, photos, seed data, Excel import script | 08 §1, 02, 03 FR-INV-011 |
| M2 | Customer catalog: header, footer, home, category page, product page, back-in-stock form | 11, 02, 10 FR-MKT-001 |
| M3 | Cart (drawer on laptop, page on phone) and checkout page | 04, 11 §5.6, §5.9 |
| M4 | PayHere payment, holds, orders, confirmation page, order emails, Track my order | 05, 06, 04 §4 |
| M5 | Stock screens: shop sale, receive, adjust, history, low stock | 03, 08 |
| M6 | Order operations: packing and shipping, cancellations by reason, missing items, returned parcels, exchanges, credit codes, refunds | 06, 07, 05 FR-PAY-009 |
| M7 | Marketing: alerts sending, newsletter, cookie bar, GA4 and Pixel, policy pages | 10, policy brief |
| M8 | Admin home pages, permission checks review, speed check, launch checklist | 08 §2, 01 §4, 09 |

## Rules for every session (also in CLAUDE.md)

- Build only what the spec marks Approved. If something is missing, unclear or contradicts another file, **stop and ask me**. Don't decide business rules yourself.
- Put requirement IDs in commit messages, branch names where useful, and test names. Write tests from the spec's acceptance criteria.
- One branch per milestone. Small commits. Never commit `.env.local` or any secret.
- Log every session in `docs/dev/progress.md`, including questions and anything that differs from the spec.
- Read only what the routing table in `CLAUDE.md` sends you to.
- Work only inside `~/Desktop/I-BRANDZ/ibrandz-store`. The spec master copy is `~/Desktop/I-BRANDZ/product-spec/`; never edit it from here.
