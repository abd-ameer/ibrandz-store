# Codebase map

Read this before searching the code. Keep it under 60 lines. Every PR that adds a shared route, helper or module updates it. Details: `docs/tech/architecture.md`, `docs/tech/data-model.md`.

## Folders
| Path | What |
|---|---|
| `apps/shop` | Customer site, port 3000. Also `/api/payhere/notify` and all `/api/cron/*` |
| `apps/admin` | Admin, port 3001, own subdomain. Root layout is force-dynamic (nothing cached) |
| `packages/core` | Prisma (`prisma/`), db client, env, money and **all** business logic. Import as `@ibrandz/core/<path>` |
| `packages/ui` | `tokens.css` (tokens + Tailwind theme), `font.ts` (Geist), shared components (`button.tsx`) |
| `apps/*/e2e` | Playwright tests per app. Root `playwright.config.ts` starts both apps |

Apps never import Prisma (ESLint blocks it). They call core helpers.

## Shared helpers (always use these, never re-implement)
| Helper | File (under `packages/core/src/`) | What it does | Spec |
|---|---|---|---|
| `requireRole()` | `auth/require-role.ts` (P1) | Server-side role check in every admin action and route; logs refusals | FR-ROL-001 |
| `PERMISSIONS` | `auth/permissions.ts` (P1) | The 01 §4 matrix as one table | FR-ROL-001 |
| `audit()` | `audit.ts` (P1) | Writes the audit log inside the caller's transaction | FR-ROL-002 |
| `applyStockMovement()` | `stock/apply-stock-movement.ts` (P1) | The only way to change stock | FR-INV-001, FR-INV-002 |
| Holds | `holds/` (P1) | Create, release, convert, `releaseExpiredHolds()` | FR-PAY-006 |
| Credit | `credit/` (P1/P6) | Hold, take, release, restore, issue, void | FR-CRD-001 to 006 |
| Email adapter | `email/` (P1) | `sendEmail()` with outbox and dedupe (Mailpit locally) | FR-ORD-008 |
| Storage adapter | `storage/` (P1) | Saves product photos (local disk now) | NFR-PERF-003 |
| `withCronSecret()` | `cron/guard.ts` (P1) | Guards cron routes | NFR-TECH-001 |
| `db` | `db.ts` | The one Prisma client (server-only) | |
| `env()` | `env.ts` | Checked env vars; both apps check at start-up | |
| `formatLKR()`, `assertLKR()` | `money.ts` | Whole-LKR money | |
| `Button` | `packages/ui/src/button.tsx` | Primary and secondary buttons (11 §6.1) | DES-010 |

## Routes
| Route | App | What | Who |
|---|---|---|---|
| `/` | shop | M0 token check page (replaced in P3a) | Anyone |
| `/` | admin | M0 placeholder (replaced in P1) | Staff |

## Cron routes (apps/shop; also listed in `scripts/dev-cron.sh`)
| Route | What | How often |
|---|---|---|
| `/api/cron/release-holds` (P1/P5) | Expire unpaid orders, release stock and credit holds | Every minute |
| `/api/cron/retry-emails` (P1) | Resend queued emails | Every 5 minutes |
| `/api/cron/send-alerts` (P9) | Back-in-stock sending | Every 5 minutes |
| `/api/cron/expire-alerts` (P9) | 90-day alert expiry | Daily |

## Test helpers
- Unit and integration tests: `packages/*/src/**/*.test.ts`, `packages/core/test/**`, `apps/*/src/**/*.test.ts` (root `vitest.config.ts`; `server-only` is stubbed).
- Concurrency tests use the docker Postgres (`DATABASE_URL`), never mocks.
- Seed reference data: `npm run db:seed` (option types, size lists, fits, districts, placeholder fees, settings).
