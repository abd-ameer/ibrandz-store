# Architecture

Status: **draft for review (M0)**. Spec v0.30. Product behaviour lives only in `docs/spec/`. This file is about *how* it is built.

## 1. Shape

**One Next.js app** (App Router, TypeScript) on port 3000, with one PostgreSQL 16 database (Prisma 7 with `@prisma/adapter-pg`). The customer site is at `/` and the admin at `/admin` on the same site (CR-013, DEC-161).

```text
           customers                        staff
               │                              │
   ┌───────────▼──────────────────────────────▼───────────┐
   │ Next.js app (one process, port 3000)                 │
   │                                                      │
   │  src/app/(shop)   customer pages   /                 │
   │  src/app/admin    admin pages      /admin  (no-store,│
   │                   + server actions          noindex) │
   │  src/app/api      /api/payhere/notify                │
   │                   /api/cron/*   (CRON_SECRET)        │
   │        │ thin: parse input, call a helper, render    │
   │        ▼                                             │
   │  src/core   all business logic + Prisma ─────────────┼──► PostgreSQL 16
   │             (the only code that imports Prisma) ─────┼──► SMTP (Mailpit locally)
   │                                              ────────┼──► photo storage
   │  src/ui     tokens, Tailwind theme, Geist, components│
   └──────────────────────────────────────────────────────┘
```

Rules:

- **Business logic lives only in `src/core`.** Pages, forms, server actions and route handlers are thin: they parse input, call a core helper and render the result. Nothing outside `src/core` writes stock, orders, credit, prices or anything else itself.
- **Only `src/core` imports Prisma.** ESLint (`no-restricted-imports` on everything outside `src/core`, `prisma/` and `prisma.config.ts`) refuses `@prisma/*` and the generated client. Data comes through core functions only.
- Nothing is host-specific. Email, photos and timed jobs sit behind adapters and plain HTTP routes (NFR-HOST-001, OQ-043).

## 2. Folders

```text
src/
  app/
    layout.tsx                root layout: <html>, Geist, globals.css
    (shop)/                   customer pages: home, category, product, cart, checkout, confirmation, track, policies
    admin/                    admin pages. layout.tsx: noindex, rendered per request, never cached
    admin/login/              the only admin page usable without a session (P1)
    api/payhere/notify/route.ts   PayHere server notification (FR-PAY-004)
    api/cron/<job>/route.ts       timed jobs, each wrapped in withCronSecret()
  components/shop/, components/admin/   page-specific composites (Header, Footer, ProductCard...)
  core/                       import as "@/core/<path>". The only code that imports Prisma
    db.ts                     the single Prisma client (server-only)
    env.ts                    checked environment (instrumentation.ts calls env() at start-up)
    money.ts                  whole-LKR helpers
    auth/                     sessions, passwords, permissions table, requireRole()
    audit.ts                  audit()
    stock/                    applyStockMovement(), stock reads
    holds/                    createHolds(), releaseHold(), convertHolds(), releaseExpiredHolds()
    credit/                   credit codes: issue, hold, take, release, restore, void
    orders/                   create, status changes, cancellations, missing-item removals, refunds
    payhere/                  signature check, amount parsing, notification handling
    email/                    adapter interface, SMTP transport, templates, outbox
    storage/                  adapter interface, Cloudinary (resizes on delivery), local disk for tests
    cron/guard.ts             withCronSecret()
    generated/prisma/         generated client (git-ignored, made by npm install)
    test/                     test helpers; integration tests on the real Postgres (stock, holds, credit)
  ui/
    tokens.css                design tokens + Tailwind @theme (11 §3, §11)
    font.ts                   Geist via next/font/local (DES-002), fonts/ + OFL.txt
    button.tsx ...            shared components from 11 §6
  instrumentation.ts          env check at start-up
prisma/
  schema.prisma, migrations/, seed.ts
prisma.config.ts              reads .env.local
e2e/                          Playwright tests for / and /admin
```

`src/app/globals.css` is `@import "tailwindcss"; @import "../ui/tokens.css";`. The `@/` alias points at `src/`.

## 3. Shared helpers: one fixed home each

Every later issue **must** use these. Never re-implement or bypass them. P1 builds them; the signatures here are the contract.

| Helper | Import from | Contract | Spec |
|---|---|---|---|
| `requireRole(...roles)` | `@/core/auth/require-role` | Reads the admin session cookie (§4) and loads the staff member. It refuses when there's no session, the session is expired or revoked, the account is disabled, or the role is not allowed. A refusal throws `ForbiddenError` **and** writes an `AuditLog` row with `outcome: DENIED`. On success it returns the staff member. Who may do what comes only from 01 §4, written once as `PERMISSIONS` in `@/core/auth/permissions`. Example: `await requireRole(...PERMISSIONS["credit.void"])` | FR-ROL-001 |
| `audit(tx, entry)` | `@/core/audit` | Writes one `AuditLog` row inside the caller's transaction, so a change and its record commit together. `entry = { staffId, action, entityType, entityId, before?, after? }` | FR-ROL-002 |
| `applyStockMovement(tx, m)` | `@/core/stock/apply-stock-movement` | **The only code that writes `Variant.stock`.** Runs one conditional `UPDATE "Variant" SET stock = stock + $change WHERE id = $id AND stock + $change >= 0 RETURNING stock`. If no row comes back it throws `InsufficientStockError`. Otherwise it writes the `StockMovement` (before, after, reason, who, links). It must run inside `db.$transaction`. A DB `CHECK (stock >= 0)` is the second line of defence. Concurrency tests run on real Postgres | FR-INV-001, FR-INV-002 |
| Holds | `@/core/holds` | A hold is a `Hold` row plus `applyStockMovement(ORDER_HOLD, -qty)`. Release is `HOLD_RELEASED, +qty`. Convert (on Paid) changes no stock. The credit hold (FR-CRD-005) is created, released and taken in the same transactions. `releaseExpiredHolds()` runs from the cron route **and** before stock is read for display, so releases don't depend on the scheduler alone | FR-PAY-006, FR-CRD-005 |
| Credit | `@/core/credit` | Conditional `UPDATE "CreditCode" SET balance = balance - $x WHERE id = $id AND balance >= $x`, plus a `CreditUse` row. A DB `CHECK (balance >= 0)` backs it up | FR-CRD-003 to FR-CRD-006 |
| Orders | `@/core/orders` | Order creation, every status change (with `OrderStatusEvent`), cancellations, removals and refunds. Each one is a single transaction that calls the stock, credit, audit and email helpers | 06, FR-PAY-009 |
| Email adapter | `@/core/email` | `sendEmail({ dedupeKey, kind, to, subject, html, text, orderId? })` writes an `EmailMessage` (with a unique `dedupeKey`, so a repeat is a no-op) and sends through the `EmailTransport` interface. Locally that is SMTP to Mailpit. Failed sends are retried by cron. Links use `APP_URL` (customer pages) and `APP_URL/admin` (staff invites and resets) | FR-ORD-008, FR-PAY-008 |
| Storage adapter | `@/core/storage` | `interface Storage { put(key, bytes, contentType) -> { key, width, height }; url(key, { width? }); delete(key) }`. `cloudinaryStorage` is used when `CLOUDINARY_URL` is set (DEC-162, NFR-STOR-001): server-side upload under `CLOUDINARY_FOLDER`, resizing done by Cloudinary on delivery (`f_auto,q_auto,w_<width>`, NFR-PERF-003). `localDiskStorage` writes under `<repo>/uploads` (git-ignored) for tests and CI only. The DB stores key, width and height, never URLs. A Cloudinary loader for `next/image` stops Next.js resizing twice | FR-CAT-008, NFR-STOR-001, NFR-PERF-003 |
| `withCronSecret(handler)` | `@/core/cron/guard` | Wraps a `POST` route handler under `src/app/api/cron`. A wrong or missing `Authorization: Bearer <CRON_SECRET>` gets a 401 (constant-time compare). Every job is safe to run twice at once (conditional updates, `FOR UPDATE SKIP LOCKED`) | NFR-TECH-001 |
| Money | `@/core/money` | Whole LKR integers everywhere: DB `Int`, TS `number`, checked by `assertLKR()`. `formatLKR()` is for display only. PayHere's `"2490.00"` is parsed to an integer at the boundary in `core/payhere`. No floats, cents or Decimal | CLAUDE.md 5 |
| Env | `@/core/env` | `env()` returns the checked variables. `src/instrumentation.ts` calls it, so a missing required variable stops start-up with a list of names. Code never reads `process.env` directly | |

## 4. Authentication and authorization (admin)

- **Session cookie:** `__Host-ibz_admin`, set by the admin login action with `HttpOnly; Secure; SameSite=Strict; Path=/` and no `Domain`. The `__Host-` prefix requires `Path=/`, so the browser sends the cookie with every request to the site, not only `/admin` (CR-013 risk 2). That is acceptable because JavaScript can't read it (HttpOnly), other sites can't make the browser send it (SameSite=Strict), and only `requireRole()` ever looks at it. The cookie holds a random 32-byte token; the database stores only its SHA-256 hash in `Session`. Browsers accept `Secure` cookies on `http://localhost`, so local development works without HTTPS.
- Sessions end after 8 hours with no activity (FR-ADM-001). Disabling a staff member revokes all their sessions at once (FR-ADM-003).
- **Authorization never depends on middleware.** There is no auth check in `proxy.ts` (Next 16's middleware) and no "protected routes" list. **Every** admin server action and route handler calls `requireRole()` as its first line, and the core helpers that need a role check do it again. The admin layout may redirect to `/admin/login` when there is no session, but only as a convenience: hiding a page or button is never the check (FR-ROL-001).
- CSRF: `SameSite=Strict` plus Next's built-in origin check on server actions.
- Customer pages have no staff auth at all and never read the admin cookie. Customer links that act on an order (Track my order, Request cancellation, bottom-sheet "Yes", Join link) carry a random token whose hash is stored on the order.

## 5. Caching

`cacheComponents: true` (Next 16): nothing is cached unless code opts in with `"use cache"`.

| Part | Rule | How |
|---|---|---|
| `/admin` | **Nothing is cached.** Every page and action renders per request | `next.config.ts` sends `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`, `X-Frame-Options: DENY` and `Referrer-Policy: same-origin` for `/admin/:path*`. `src/app/admin/layout.tsx` awaits `connection()`, so no admin page is rendered at build time, and sets robots metadata. **Never use `"use cache"`, `unstable_cache` or `revalidate` anywhere under `src/app/admin`.** An e2e test checks the headers |
| Customer pages | **Stock and price are always read fresh** | Product, category, cart and checkout read them per request (in a `<Suspense>` boundary for streaming). They are never inside `"use cache"`. Checkout re-reads both inside the order transaction (FR-CHK-004). Only data that cannot change through the admin, such as policy text compiled into the code, may be cached |

**Later option, not at launch:** because the admin and the shop now share one process, an admin action can call `revalidateTag()` and clear the shop's cache directly. If NFR-PERF-001 ever needs it, catalog data *without* stock and price (names, photos, descriptions) can be cached with `"use cache"` + `cacheTag("product:<id>")`, and every admin action that changes it calls `revalidateTag`. Stock and price stay fresh even then.

## 6. Payment path and cron

- **Pay tapped** (server action, then `core/orders`). One transaction re-checks prices, creates the order and lines (snapshots), creates the holds, holds the credit, and sets `holdExpiresAt = now + 10 min`.
- **PayHere notification** (`src/app/api/payhere/notify/route.ts`, then `core/payhere`):
  1. Verify the signature and always log a `PaymentNotification`.
  2. In one transaction, run `UPDATE "Order" SET status='PAID' WHERE id=$1 AND status='AWAITING_PAYMENT'`.
  3. If that updates no rows, the notification is a duplicate or arrived late, and nothing changes. A late success gets an `AttentionItem` and its payment reference is kept (FR-PAY-007, OQ-023).
  4. Otherwise the holds are converted, the credit is taken, and the confirmation email is queued with `dedupeKey = order-confirmation:<number>`.
- The return page **never** changes payment state (FR-PAY-004).

Cron routes live under `src/app/api/cron`, are `POST`, and are guarded by `withCronSecret()`. `scripts/dev-cron.sh` calls them every minute against port 3000.

| Route | What | How often | Phase |
|---|---|---|---|
| `/api/cron/release-holds` | Expire unpaid orders after 10 minutes: release the stock and credit holds, and set the order to Expired | Every minute | P1 route, P5 order logic |
| `/api/cron/retry-emails` | Resend queued `EmailMessage` rows (with backoff; give up after 5 tries) | Every 5 minutes | P1 |
| `/api/cron/send-alerts` | Back-in-stock: Active → Due, then send after 45 minutes | Every 5 minutes | **P9 only** |
| `/api/cron/expire-alerts` | Alerts older than 90 days → Expired | Daily | **P9 only** |

## 7. Libraries

zod 4 (validation), lucide-react with stroke 1.25 (DES-008), nodemailer (SMTP), `node:crypto` scrypt (passwords), sharp (P2, resizing), Vitest 5 and Playwright.

## 8. One app: what to watch

The three risks named in CR-013, and how the build handles each.

| # | Risk | Plan |
|---|---|---|
| 8.1 | A bug in a public page shares a process with the admin, so the server-side role check matters even more (FR-ROL-001) | `requireRole()` is the first line of every admin server action and route handler, and core helpers that need a role check it again. No auth in `proxy.ts`, no reliance on hidden buttons or the admin layout. Only `src/core` touches the database (ESLint). Each admin action's tests include a call without a session (or with the wrong role) that must be refused |
| 8.2 | The admin session cookie is sent to every page of the site (`__Host-` requires `Path=/`) | It stays `HttpOnly`, `Secure` and `SameSite=Strict`, holds only a random token (hash in the database), and is read only by `requireRole()`. Customer pages never read or echo it. React escapes output by default; never use `dangerouslySetInnerHTML` with customer or staff input. A Content-Security-Policy is part of the 09 round 2 security work |
| 8.3 | A heavy admin task (for example the Excel import, FR-INV-011, or photo resizing) runs on the same server as the shop | The Excel import is a script run from the command line, not a request. Photo resizing is done by Cloudinary, not on this server (DEC-162), and uploads are capped at 5 MB. Anything slower than a few seconds goes in a cron-driven job, not in a request. Watch response times (NFR-PERF-001) after launch |

## 9. Security basics (09 round 2 not written yet, so normal good practice)

- Tokens (sessions, invites, resets, order links): 32 random bytes; only the SHA-256 hash is stored.
- Rate limits (sign-ups at 10 per hour per IP, FR-MKT-001 and FR-MKT-007; login lockout, FR-ADM-001) are stored in the database, because there may be several instances.
- No bank details, card data or raw IPs are stored (FR-PAY-009); rate-limit keys are hashed.
- `/admin` responses send `X-Frame-Options: DENY` and `Referrer-Policy: same-origin`. P8 adds a `robots.txt` that disallows `/admin`.
