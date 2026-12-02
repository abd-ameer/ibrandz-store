# Architecture

Status: **draft for review (M0)**. Spec v0.28. Product behaviour lives only in `docs/spec/`. This file is about *how* it is built.

## 1. Shape

An npm workspaces monorepo with **two separate Next.js apps** (App Router, TypeScript), sharing two packages and one PostgreSQL 16 database (Prisma 7 with `@prisma/adapter-pg`).

```text
                 customers                                staff
                     │                                      │
      ┌──────────────▼──────────────┐        ┌──────────────▼──────────────┐
      │ apps/shop  (port 3000)      │        │ apps/admin (port 3001)      │
      │ customer pages              │        │ admin pages + server actions│
      │ /api/payhere/notify         │        │ own subdomain in production │
      │ /api/cron/*  (CRON_SECRET)  │        │ own session cookie          │
      └──────────────┬──────────────┘        └──────────────┬──────────────┘
                     │   import the same helpers            │
                     └──────────────►┌─────────────────┐◄───┘
                                     │ packages/core   │──► PostgreSQL 16
                                     │ all business    │──► SMTP (Mailpit locally)
                                     │ logic + Prisma  │──► photo storage
                                     └─────────────────┘
                     packages/ui: tokens, Tailwind theme, Geist, components (both apps)
```

Rules:

- **Business logic lives only in `packages/core`.** The apps hold pages, forms, server actions and route handlers. Those are thin: they parse input, call a core helper and render the result. Neither app writes stock, orders, credit, prices or anything else itself.
- **Apps never import Prisma.** ESLint (`no-restricted-imports` on `apps/**`) refuses `@prisma/*` and the generated client in app code. Data comes through core functions only.
- Nothing is host-specific. Email, photos and timed jobs sit behind adapters and plain HTTP routes (NFR-HOST-001, OQ-043).

## 2. Folders

```text
apps/
  shop/                       @ibrandz/shop, port 3000
    src/app/                  customer pages: home, category, product, cart, checkout, confirmation, track, policies
    src/app/api/payhere/notify/route.ts   PayHere server notification (FR-PAY-004)
    src/app/api/cron/<job>/route.ts       timed jobs, each wrapped in withCronSecret()
    src/components/           shop-only composites (Header, Footer, ProductCard...)
    src/instrumentation.ts    env check at start-up
    e2e/                      Playwright tests for the customer site
  admin/                      @ibrandz/admin, port 3001
    src/app/                  admin pages. Root layout: force-dynamic, noindex
    src/app/login/            the only page usable without a session
    src/components/           admin-only composites
    e2e/                      Playwright tests for the admin
packages/
  core/                       @ibrandz/core: import as "@ibrandz/core/<path>"
    prisma/schema.prisma, migrations/, seed.ts
    prisma.config.ts          reads the root .env.local
    src/db.ts                 the single Prisma client
    src/env.ts                checked environment (both apps call env() at start-up)
    src/money.ts              whole-LKR helpers
    src/auth/                 sessions, passwords, permissions table, requireRole()
    src/audit.ts              audit()
    src/stock/                applyStockMovement(), stock reads
    src/holds/                createHolds(), releaseHold(), convertHolds(), releaseExpiredHolds()
    src/credit/               credit codes: issue, hold, take, release, restore, void
    src/orders/               create, status changes, cancellations, missing-item removals, refunds
    src/payhere/              signature check, amount parsing, notification handling
    src/email/                adapter interface, SMTP transport, templates, outbox
    src/storage/              adapter interface, local-disk implementation, resizing
    src/cron/guard.ts         withCronSecret()
    src/generated/prisma/     generated client (git-ignored)
    test/                     integration tests on the real Postgres (stock, holds, credit)
  ui/                         @ibrandz/ui
    src/tokens.css            design tokens + Tailwind @theme (11 §3, §11)
    src/font.ts               Geist via next/font/local (DES-002), src/fonts/ + OFL.txt
    src/button.tsx ...        shared components from 11 §6
```

Each app's `globals.css` is `@import "tailwindcss"; @import "@ibrandz/ui/tokens.css";` plus an `@source` for `packages/ui/src`. Both apps use `transpilePackages` for the two packages, so there is no build step for packages.

## 3. Shared helpers: one fixed home each

Every later issue **must** use these. Never re-implement or bypass them. P1 builds them; the signatures here are the contract.

| Helper | Import from | Contract | Spec |
|---|---|---|---|
| `requireRole(...roles)` | `@ibrandz/core/auth/require-role` | Reads the admin session cookie (§4) and loads the staff member. It refuses when there's no session, the session is expired or revoked, the account is disabled, or the role is not allowed. A refusal throws `ForbiddenError` **and** writes an `AuditLog` row with `outcome: DENIED`. On success it returns the staff member. Who may do what comes only from 01 §4, written once as `PERMISSIONS` in `@ibrandz/core/auth/permissions`. Example: `await requireRole(...PERMISSIONS["credit.void"])` | FR-ROL-001 |
| `audit(tx, entry)` | `@ibrandz/core/audit` | Writes one `AuditLog` row inside the caller's transaction, so a change and its record commit together. `entry = { staffId, action, entityType, entityId, before?, after? }` | FR-ROL-002 |
| `applyStockMovement(tx, m)` | `@ibrandz/core/stock/apply-stock-movement` | **The only code that writes `Variant.stock`.** Runs one conditional `UPDATE "Variant" SET stock = stock + $change WHERE id = $id AND stock + $change >= 0 RETURNING stock`. If no row comes back it throws `InsufficientStockError`. Otherwise it writes the `StockMovement` (before, after, reason, who, links). It must run inside `db.$transaction`. A DB `CHECK (stock >= 0)` is the second line of defence. Concurrency tests run on real Postgres | FR-INV-001, FR-INV-002 |
| Holds | `@ibrandz/core/holds` | A hold is a `Hold` row plus `applyStockMovement(ORDER_HOLD, -qty)`. Release is `HOLD_RELEASED, +qty`. Convert (on Paid) changes no stock. The credit hold (FR-CRD-005) is created, released and taken in the same transactions. `releaseExpiredHolds()` runs from the cron route **and** before stock is read for display, so releases don't depend on the scheduler alone | FR-PAY-006, FR-CRD-005 |
| Credit | `@ibrandz/core/credit` | Conditional `UPDATE "CreditCode" SET balance = balance - $x WHERE id = $id AND balance >= $x`, plus a `CreditUse` row. A DB `CHECK (balance >= 0)` backs it up | FR-CRD-003 to FR-CRD-006 |
| Orders | `@ibrandz/core/orders` | Order creation, every status change (with `OrderStatusEvent`), cancellations, removals and refunds. Each one is a single transaction that calls the stock, credit, audit and email helpers | 06, FR-PAY-009 |
| Email adapter | `@ibrandz/core/email` | `sendEmail({ dedupeKey, kind, to, subject, html, text, orderId? })` writes an `EmailMessage` (with a unique `dedupeKey`, so a repeat is a no-op) and sends through the `EmailTransport` interface. Locally that is SMTP to Mailpit. Failed sends are retried by cron | FR-ORD-008, FR-PAY-008 |
| Storage adapter | `@ibrandz/core/storage` | `interface Storage { put(key, bytes, contentType); url(key); delete(key) }`. `localDiskStorage` writes under `<repo>/uploads` (git-ignored). Resizing (NFR-PERF-003) happens before `put`. **See §8.1: local disk does not work once the two apps are on different machines** | FR-CAT-008, NFR-PERF-003 |
| `withCronSecret(handler)` | `@ibrandz/core/cron/guard` | Wraps a `POST` route handler in `apps/shop`. A wrong or missing `Authorization: Bearer <CRON_SECRET>` gets a 401 (constant-time compare). Every job is safe to run twice at once (conditional updates, `FOR UPDATE SKIP LOCKED`) | NFR-TECH-001 |
| Money | `@ibrandz/core/money` | Whole LKR integers everywhere: DB `Int`, TS `number`, checked by `assertLKR()`. `formatLKR()` is for display only. PayHere's `"2490.00"` is parsed to an integer at the boundary in `core/payhere`. No floats, cents or Decimal | CLAUDE.md 5 |
| Env | `@ibrandz/core/env` | `env()` returns the checked variables. Both apps call it in `instrumentation.ts`, so a missing required variable stops start-up with a list of names. Code never reads `process.env` directly | |

## 4. Authentication and authorization (admin)

- **Session cookie belongs to the admin app only.** It's named `__Host-ibz_admin` and set by `apps/admin` with `HttpOnly; Secure; SameSite=Strict; Path=/`, and **no `Domain` attribute**. The `__Host-` prefix makes the browser enforce this, so the cookie is sent only to the admin's exact host and never to the shop. The cookie holds a random 32-byte token; the database stores only its SHA-256 hash in `Session`. Browsers accept `Secure` cookies on `http://localhost`, so local development works without HTTPS.
- Sessions end after 8 hours with no activity (FR-ADM-001). Disabling a staff member revokes all their sessions at once (FR-ADM-003).
- **Authorization never depends on middleware.** There is no auth check in `proxy.ts` (Next 16's middleware) and no "protected routes" list. **Every** server action and route handler in `apps/admin` calls `requireRole()` as its first line, and the core helpers that need a role check do it again. The admin layout may redirect to `/login` when there is no session, but only as a convenience: hiding a page or button is never the check (FR-ROL-001).
- CSRF: `SameSite=Strict`, Next's built-in origin check on server actions, and a different origin from the shop.
- The shop has no staff auth at all. Customer links that act on an order (Track my order, Request cancellation, bottom-sheet "Yes", Join link) carry a random token whose hash is stored on the order.

## 5. Caching

| App | Setting | Effect |
|---|---|---|
| `apps/admin` | `cacheComponents: false`, `export const dynamic = "force-dynamic"` in the root layout | **Nothing in the admin is cached.** Every page and action renders per request and responses carry `Cache-Control: no-store` (an e2e test checks this). `"use cache"`, `unstable_cache` and `revalidate` are never used in the admin |
| `apps/shop` | `cacheComponents: true` (Next 16) | Nothing is cached unless code opts in with `"use cache"`. **Stock and price are always read fresh**: product, category, cart and checkout read them per request (in a `<Suspense>` boundary for streaming). They are never inside `"use cache"`. Checkout re-reads both inside the order transaction (FR-CHK-004). Only data that cannot change through the admin, such as policy text compiled into the code, may be cached |

Why the shop does not cache catalog data at all at launch: the admin is a separate process, so its `revalidateTag()` cannot clear the shop's cache (§8.2).

## 6. Payment path and cron

- **Pay tapped** (shop server action, then `core/orders`). One transaction re-checks prices, creates the order and lines (snapshots), creates the holds, holds the credit, and sets `holdExpiresAt = now + 10 min`.
- **PayHere notification** (`apps/shop/src/app/api/payhere/notify`, then `core/payhere`):
  1. Verify the signature and always log a `PaymentNotification`.
  2. In one transaction, run `UPDATE "Order" SET status='PAID' WHERE id=$1 AND status='AWAITING_PAYMENT'`.
  3. If that updates no rows, the notification is a duplicate or arrived late, and nothing changes. A late success gets an `AttentionItem` and its payment reference is kept (FR-PAY-007, OQ-023).
  4. Otherwise the holds are converted, the credit is taken, and the confirmation email is queued with `dedupeKey = order-confirmation:<number>`.
- The return page **never** changes payment state (FR-PAY-004).

Cron routes all live in `apps/shop`, are `POST`, and are guarded by `withCronSecret()`. `scripts/dev-cron.sh` calls them every minute against port 3000.

| Route | What | How often | Phase |
|---|---|---|---|
| `/api/cron/release-holds` | Expire unpaid orders after 10 minutes: release the stock and credit holds, and set the order to Expired | Every minute | P1 route, P5 order logic |
| `/api/cron/retry-emails` | Resend queued `EmailMessage` rows (with backoff; give up after 5 tries) | Every 5 minutes | P1 |
| `/api/cron/send-alerts` | Back-in-stock: Active → Due, then send after 45 minutes | Every 5 minutes | **P9 only** |
| `/api/cron/expire-alerts` | Alerts older than 90 days → Expired | Daily | **P9 only** |

## 7. Libraries

zod 4 (validation), lucide-react with stroke 1.25 (DES-008), nodemailer (SMTP), `node:crypto` scrypt (passwords), sharp (P2, resizing), Vitest 5 and Playwright, concurrently (runs both dev servers).

## 8. What is harder with two apps

| # | Requirement | Why it is harder | Plan |
|---|---|---|---|
| 8.1 | FR-CAT-008, NFR-PERF-003 (photos uploaded in the admin, shown on the shop) | Local-disk storage works only while both apps share one filesystem (dev, or one server). On separate hosts the shop cannot see files the admin saved | The storage adapter stays the only way in. **Production needs a shared object store (S3-compatible) or both apps on one machine.** This goes into the host choice, OQ-043 |
| 8.2 | FR-CAT-011 ("appears on its category page right away"), FR-CHK-004 (cart re-checks price), price changes FR-CAT-005 | The admin cannot invalidate the shop's cache (separate process) | The shop doesn't cache catalog, stock or price (§5). If speed (NFR-PERF-001) later needs caching, add a `CRON_SECRET`-style signed revalidate route in the shop that the admin calls |
| 8.3 | FR-ADM-002 invites, FR-ADM-001 resets, FR-ORD-008 shipped email, FR-CRD-001 credit email | Emails sent from admin actions need links to the right app | `ADMIN_URL` for staff links and `APP_URL` for customer links. Both are required in both apps' env |
| 8.4 | FR-ROL-002, FR-ADM-006 (Needs attention after a PayHere notification) | Writes happen in the shop (notify, cron) and are read in the admin | No real problem: one database and the same core helpers. System writes use `staffId = null` |
| 8.5 | Schema changes (frozen after M0, `schema` issues) | Two deploys must not run with different schemas or core versions | Migrations run once (`npm run db:deploy`) before deploying. **Both apps always deploy together from the same commit** |
| 8.6 | NFR-HOST-001, OQ-043, OQ-049 | The host must run two Node apps, a subdomain for the admin (DNS and TLS), and the scheduler for the shop's cron | Add this to the host-choice checklist |
| 8.7 | FR-ADM-001 ("hidden from search engines") | The admin is now its own host | The `X-Robots-Tag: noindex` header, plus robots metadata on every admin page. P8 adds a `robots.txt` with Disallow-all |

## 9. Security basics (09 round 2 not written yet, so normal good practice)

- Tokens (sessions, invites, resets, order links): 32 random bytes; only the SHA-256 hash is stored.
- Rate limits (sign-ups at 10 per hour per IP, FR-MKT-001 and FR-MKT-007; login lockout, FR-ADM-001) are stored in the database, because there may be several instances.
- No bank details, card data or raw IPs are stored (FR-PAY-009); rate-limit keys are hashed.
- The admin sends `X-Frame-Options: DENY` and `Referrer-Policy: same-origin`.
