# Codebase map

Read this before searching the code. Keep it under 60 lines. Every PR that adds a shared route, helper or module updates it. Details: `docs/tech/architecture.md`, `docs/tech/data-model.md`.
## Folders
| Path | What |
|---|---|
| `src/app/(shop)` | Customer pages at `/` |
| `src/app/admin` | Admin at `/admin`. Layout: noindex, rendered per request, never cached. Never `"use cache"` here. Logged-in pages go in the `(staff)` group, which adds the catalog nav |
| `src/app/api` | `/api/payhere/notify` and all `/api/cron/*` |
| `src/core` | db client, env, money and **all** business logic. Import as `@/core/<path>`. The only code that may import Prisma |
| `src/ui` | `tokens.css` (tokens + Tailwind theme), `font.ts` (Geist), shared components |
| `prisma/` | `schema.prisma`, `migrations/`, `seed.ts` (`npm run db:seed`: reference data, then the Owner from `SEED_OWNER_EMAIL`/`SEED_OWNER_NAME` as Invited with the invite email; runs with `--conditions=react-server` so it can use core helpers) |
| `e2e/` | Playwright tests for `/` and `/admin` (`playwright.config.ts` starts the app) |

Pages, forms and routes never import Prisma (ESLint blocks it); they call core helpers.
## Shared helpers (always use these, never re-implement)
| Helper | File (under `src/core/`) | What it does | Spec |
|---|---|---|---|
| Login and sessions | `auth/login.ts`, `auth/session.ts`, `auth/current.ts` | `logIn()` (lockout, Active only), `getCurrentStaff()`, `setSessionCookie()`, `endCurrentSession()`; cookie `__Host-ibz_admin` | FR-ADM-001 |
| Passwords, tokens | `auth/password.ts`, `auth/tokens.ts` | `hashPassword()`/`verifyPassword()` (scrypt), `checkNewPassword()` (min 10); `newToken()`/`hashToken()` (32 bytes, SHA-256) | FR-ADM-001 |
| Staff accounts | `auth/staff.ts`, `auth/staff-links.ts` | `listStaff()`, `inviteStaff()`, `resendInvite()`, `disableStaff()`, `enableStaff()`, `sendPasswordReset()` (take the `requireRole("staff.manage")` result, check again, `audit()`, email after commit); `checkStaffLink()`, `acceptInvite()`, `resetPassword()`, `requestPasswordReset()` (single-use hashed `StaffToken`: invite 48 h, reset 1 h); `seedOwner()` | FR-ADM-001 to 004 |
| `requireRole()` | `auth/require-role.ts` | First line of every admin action, route and page: `await requireRole("credit.void")` (key from `PERMISSIONS`), or `requireRole()` for any Active staff. Throws `ForbiddenError` (`reason` `NO_SESSION` or `WRONG_ROLE`); a wrong role writes a DENIED `AuditLog` row. `authorize(token, key)` is the same check for tests; `assertRole(staff, key)` is the role half, for a core helper re-checking | FR-ROL-001 |
| `PERMISSIONS` | `auth/permissions.ts` | The 01 §4 matrix, one key per Approved row (e.g. `credit.void`, `money.refund`); `roleAllows()` | FR-ROL-001 |
| `audit()` | `audit.ts` | `audit(tx, { staffId, action, entityType, entityId?, before?, after? })`: one `AuditLog` row inside the caller's transaction | FR-ROL-002 |
| `applyStockMovement()` | `stock/apply-stock-movement.ts` | The only way to change stock: `(tx, { variantId, change, reason, staffId, note?, shopSaleId?, orderId?, exchangeId?, holdId? })` inside `db.$transaction`. Throws `InsufficientStockError`/`InvalidStockMovementError`. Callers do their own `audit()`. A guard test fails on any other write to `Variant.stock` | FR-INV-001, FR-INV-002 |
| Holds | `holds/` | Inside the caller's `db.$transaction`: `createHolds(tx, orderId, [{ variantId, quantity }])` (all or nothing, `ORDER_HOLD`, expires 10 min after order `createdAt` via `HOLD_MINUTES`; throws `InsufficientStockError`), `releaseHolds(tx, orderId)` (`HOLD_RELEASED`), `convertHolds(tx, orderId)` (no stock change); each returns how many holds it settled, and a hold settles once. `releaseExpiredHolds(now?)` runs its own transaction per order | FR-PAY-006, FR-INV-001 |
| Categories | `catalog/` | `categories.ts`: `listCategories()` (with product count), `createCategory()`, `renameCategory()`, `deleteCategory()` (refused while it has products), all taking the `requireRole("categories.manage")` result. No-session code: `size-lists.ts`, `category-code.ts`, `slug.ts` (`slugify()`), `launch-categories.ts` | FR-CAT-001, 002, 012, 019 |
| Fits | `catalog/fits.ts` | `listFits()` (with product count), `addFit()`, `renameFit()`, `deleteFit()` (refused while a product uses it), all taking the `requireRole("fits.add")` result; `findOrCreateFit(name)` (no session, for the import; matched ignoring capitals, says if `created`) | FR-CAT-010 |
| Products | `catalog/products.ts`, `sku.ts`, `option-types.ts` | `listProducts(actor, { status })` (filters), `getProduct()`, `getProductFormChoices()`, `createProduct(actor, input, { onCreated? })` (Draft; `"system"` as actor for the import), `updateProduct()` (price change writes `PriceChange` + `audit()`), `setVariantEnabled()`. Variants never deleted; new ones start at stock 0. SKUs follow colour renames while `publishedAt` is null (DEC-180): publishing sets it once. No-session: `colourCode()`, `buildSku()`, `ensureColourType()` | FR-CAT-004 to 006, 011, 012, 019, FR-ADM-010 |
| Stock import | `catalog/import/` | `checkImportRows(rows)` (writes nothing), `importProducts(rows)` (Draft, System actor, `INITIAL_IMPORT` movement per variant, a colour/size with no row switched off, DEC-183; report: loaded/refused rows, fits created). File reading only in `scripts/import-stock.ts` | FR-INV-011 |
| Publish and Hide | `catalog/publish.ts` | `publishProduct()` (refused while a colour has no photo, naming each; sets `publishedAt` once), `unpublishProduct()` (Hide: back to Draft); both `audit()` | FR-CAT-011, FR-CAT-008 |
| Price changes | `catalog/price-changes.ts` | `listPriceChanges(actor, { productId? })` (newest first), `listPriceChangeProducts()`. Owner only: `assertRole("prices.history")` | FR-ADM-010 |
| Photos per colour | `catalog/photos.ts` | `listProductPhotos()`, `addProductPhotos()` (max 6 per colour, all or none), `reorderProductPhotos()`, `removeProductPhoto()`; `readPhotoFile()`, `deleteStoredFile()` (after commit, never throws); `coloursWithoutPhotos()`, `listingPhotoFor()` | FR-CAT-008 |
| Size charts | `catalog/size-charts.ts` | `sizeChartFor(product)` (own chart's `{ key, width, height }`, else category's, else null), `listCategorySizeCharts()`, `getProductSizeChart()`, `setCategorySizeChart()`, `setProductSizeChart()`, `removeSizeChart()`; at least 750 px wide | FR-CAT-009 |
| Credit | `credit/` (P1/P6) | Hold, take, release, restore, issue, void | FR-CRD-001 to 006 |
| Email adapter | `email/` | `sendEmail()` with outbox and dedupe (call after the transaction commits), `retryEmails()`, `emailLayout()`, `escapeHtml()`. SMTP, Mailpit locally | FR-ORD-008 |
| Storage adapter | `storage/` | `storage().put(path, bytes, contentType)` returns `{ key, width, height }`; `url(key, { width? })`; `delete(key)`. Save only key/width/height. Refuses over 5 MB and non JPG/PNG/WEBP. Cloudinary if `CLOUDINARY_URL`, else `<repo>/uploads` (tests, CI). Show with `<Image src={storage().url(key)} width height sizes>`; `image-loader.ts` adds the width; `limits.ts` safe in the browser | NFR-STOR-001, NFR-PERF-003 |
| `withCronSecret()` | `cron/guard.ts` | Guards cron routes | NFR-TECH-001 |
| `db`, `env()`, money | `db.ts`, `env.ts`, `money.ts` | The one Prisma client (server-only); checked env vars (checked at start-up); `formatLKR()`/`assertLKR()` for whole-LKR money | |
| UI components | `src/ui/` | `Button` (`button.tsx`, primary/secondary, 11 §6.1); `TextField`/`Select`/`Textarea` (`text-field.tsx`/`select.tsx`/`textarea.tsx`: label, 48 px field, 16 px text, error under field, 11 §5.9); `ConfirmDialog` (`confirm-dialog.tsx`, open with `ref.current.showModal()`); `ImageUpload` (`image-upload.tsx`: one image, preview, type/size check, own form; file arrives as `photo`); `NoPhotoBox` (`no-photo-box.tsx`, plain 4:5 box, no-photo colour); `SizeChartImage` (`size-chart-image.tsx`, reserves its saved width/height); `AdminNav` (`admin-nav.tsx`: catalog links + Price changes for Owner; rendered by `admin/(staff)/layout.tsx`) | DES-010, DES-091, FR-CAT-008, FR-CAT-009, FR-ADM-011 |
## Routes
- `/` — `src/app/(shop)/page.tsx`: M0 token check page (replaced in P3a). Anyone
- `/admin` — `src/app/admin/(staff)/page.tsx`: placeholder home (name, role, Log out; replaced in P7). Staff
- `/admin/login` — `src/app/admin/login/`: login form and action; `?password=set` note, Forgot password link. Anyone
- `/admin/categories` — `src/app/admin/(staff)/categories/`: list, Add, Rename, Delete. Staff
- `/admin/products`, `/new`, `/[id]` — `src/app/admin/(staff)/products/`: list (`?status=draft|published`), add, edit; `[id]/page.tsx` has one component per section from `_components/`. Staff
- `/admin/price-changes` — `src/app/admin/(staff)/price-changes/`: history, whole store or `?product=<id>`; linked from the product page. Owner
- `/admin/size-charts` — `src/app/admin/(staff)/size-charts/`: a chart per category — upload, replace, remove (`admin/_components/` has `RemoveImageButton`, asks first). Staff
- `/admin/settings/staff` — `src/app/admin/(staff)/settings/staff/`: staff list, Add staff member, Resend invite, Disable, Re-enable, Send password reset. Owner
- `/admin/invite/[token]`, `/admin/reset-password/[token]`, `/admin/forgot-password` — same folders under `src/app/admin/`: set a password from an emailed link; Forgot password gives the same answer for any email. Anyone with the link
- `/api/uploads/*` — `src/app/api/uploads/[...key]/route.ts`: local-disk photos (tests, CI); 404 with Cloudinary. Anyone
## Cron routes (`src/app/api/cron`; also listed in `scripts/dev-cron.sh`)
`release-holds` releases expired stock holds (`releaseExpiredHolds()`), every minute (P5 adds setting the order to Expired, P6 the credit holds). `retry-emails` resends queued emails, every 5 minutes. `send-alerts` (P9) back-in-stock sending, every 5 minutes. `expire-alerts` (P9) 90-day alert expiry, daily.
## Test helpers
Unit/integration: `src/**/*.test.ts`, helpers in `src/core/test/` (`vitest.config.ts`; `server-only` stubbed, `.env.local` loaded by `test/load-env.ts`). Concurrency tests use the docker Postgres (`DATABASE_URL`), never mocks.
`createTestStaff()`/`deleteTestStaff()` (`staff.ts`): staff with a known password, any role/status; delete also removes sessions, tokens, emails, audit rows. `testOwner()` (the Active Owner, or a new one; delete only if `created`), `createTestSession()` (cookie value).
`createTestOrder({ createdAt? })`/`deleteTestOrders(ids)` (`order.ts`): a minimal Awaiting payment order (no lines) on a test district; delete also removes its holds and linked stock movements — call before `deleteTestVariants()`. `createTestVariant({ stock })`/`deleteTestVariants()` (`variant.ts`): a Draft product with one variant; starting stock goes in as an `INITIAL_IMPORT` movement.
`createTestCategory()`/`deleteTestCategories(ids)`/`freeTestCode()` (`category.ts`; delete also removes its products). `createTestProduct({ sizes, colours })`/`deleteTestProducts(ids?)` (`product.ts`; call before deleting their categories). `createTestPhoto({ productId, colour? })` (`photo.ts`): a `ProductPhoto` row with a fake key, no upload. `testPng(width, height)` (`png.ts`).
Tests always store photos on local disk (`test/load-env.ts`, `playwright.config.ts`); a dev server already running keeps its own `.env.local` settings.
