# I-BRANDZ store: rules for every session

Online store and admin for I-BRANDZ, a small men's clothing shop in Colombo (LKR 1,000 to 5,000, Sri Lanka only, English only). The customer site is mobile-first; the admin is desktop-first but must work on a 360 px phone. Launch target 2026-12-10. Spec version **v0.37**.

## Stack
- One Next.js app (App Router + TypeScript), Tailwind, PostgreSQL 16 + Prisma 7, Vitest, Playwright. Port 3000 (CR-013, DEC-161):
  - `src/app/(shop)`: customer pages at `/`.
  - `src/app/admin`: admin at `/admin`. Never cached, hidden from search engines.
  - `src/app/api`: `/api/payhere/notify` and every `/api/cron/*` route.
  - `src/core`: db client, env, money and **every** shared server helper and all business logic. The only code that may import Prisma (ESLint enforces it). Pages, forms and routes stay thin and call these helpers; they never write stock, orders or credit themselves.
  - `src/ui`: design tokens, Tailwind theme, Geist font, shared components.
  - `prisma/`: schema, migrations, seed.
- One `.env.local` at the repo root, read by the app and Prisma.
- Local services: `docker compose up -d` (Postgres, Mailpit inbox at http://localhost:8025).
- Dev machine is Ubuntu. Every command and script must work in bash. Use `docker compose`, not `docker-compose`.
- No host yet. Timed jobs are plain routes under `src/app/api/cron` protected by `CRON_SECRET`; locally `scripts/dev-cron.sh` calls them.

## Commands
All from the repo root.

| Need | Command |
|---|---|
| Run the app | `npm run dev` (site http://localhost:3000, admin http://localhost:3000/admin) |
| Check before every commit | `npm run verify 2>&1 \| tail -n 40` (typecheck, lint, unit tests for changed files) |
| End-to-end test for one requirement | `npm run test:e2e -- --grep "FR-XXX-NNN" 2>&1 \| tail -n 40` (starts the app) |
| Full suites | CI runs them on every PR. Run locally only to reproduce a CI failure |
| Read a requirement | `scripts/spec.sh FR-INV-003 DES-022 11:5.6` (prints only those blocks) |
| Database migration | `npm run db:migrate -- --name <name>`, only in issues labelled `schema` (M0 made the first migration) |
| Seed reference data | `npm run db:seed` |

Keep tool output short. Pipe anything long through `tail -n 40`.

## How to work
- One GitHub issue = one branch `issue-<n>-<slug>` from `dev` = one PR **into `dev`**. Start with `/work-issue <n>`. Never push to `dev` or `main`, never open a PR into `main`, never merge a PR: Abdullah merges, and only he releases `dev` into `main`.
- Read the issue, then `docs/dev/codebase-map.md`, then only the spec blocks the issue names (with `scripts/spec.sh`). Never open whole files in `docs/spec/`. Don't search the codebase for something the map already tells you.
- Build only Approved requirements inside the issue's scope. If a rule is missing, unclear or contradicts another file: stop, comment the question on the issue, add the label `agent:blocked`. Never decide business behaviour yourself.
- Requirement IDs go in commit messages, the PR title and test names. Tests come from the acceptance criteria.
- Never edit `docs/spec/`. If this file and a spec module disagree, the module wins; report it.
- Never commit `.env.local` or any secret.
- When you add a route, helper or module other issues will need, update `docs/dev/codebase-map.md` in the same PR.
- Don't read `docs/spec/HANDOVER.md`, `00-product-overview.md`, or the whole of `decision-log.md`, `change-log.md`, `open-questions.md` (use `scripts/spec.sh DEC-123` for one entry).
- Extra context only when the issue needs it: `docs/dev/business-rules.md`, `docs/dev/glossary.md`, `docs/dev/open-and-deferred.md`.

## Invariants: these can be broken from anywhere, never break them
1. **Permissions on the server.** Every admin action checks the role with the shared `requireRole()` helper (FR-ROL-001). Hiding a button is not a check. Who may do what is defined only in `01-scope-and-roles.md` §4. Owner only: money refunds, voiding credit codes, revenue, staff, delivery fees, subscribers.
2. **One shared stock count** for the shop and the website. Stock changes only through the shared stock service (`applyStockMovement()`): a conditional update in a transaction so stock never goes below 0, plus a movement record with reason, who and when (FR-INV-001, FR-INV-002). Never write a variant's stock directly. Concurrency tests run on real Postgres, never mocks.
3. **Paid only from PayHere's verified server notification**, never from the return page. A repeated notification changes nothing (FR-PAY-004, FR-PAY-008). Stock is held 10 minutes while the customer pays, then released (FR-PAY-006).
4. **Audit log.** Every admin change to prices, stock, orders, credit, fees, subscribers or staff goes through the shared `audit()` helper (FR-ROL-002).
5. **Money** is whole LKR stored as integers. **Never store bank details** (FR-PAY-009).
6. **Consent** is always an active choice: nothing pre-ticked, every sign-up saved with time and source (DEC-020, FR-MKT-006).
7. **Never add:** search bar, colour filter, coupons or discounts, customer accounts, cash on delivery, SMS, Koko, newsletter sender. **Phase P9, about one week after launch (CR-011):** back-in-stock sending, subscriber screen and export, cookie bar, GA4, Meta Pixel. Build those only in a P9 issue.
8. **Colours.** Black is always `#141414`. Champagne `#B49C7C` appears only on black areas (announcement bar text, black hero eyebrow and rule, home brand strip), never on buttons, text on white, links or states (DEC-157). Tokens and layouts come only from `11-design-system.md`.
9. **Phones.** Customer site: no sideways scroll at 360 px, tap targets at least 44 px, form inputs 16 px text.
10. **Shared adapters.** Emails go through the email adapter, photos through the storage adapter, timed jobs through cron routes guarded by `CRON_SECRET`. Where each helper lives is in `docs/tech/architecture.md` and `docs/dev/codebase-map.md`.
