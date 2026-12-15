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

Pages, forms and routes never import Prisma (ESLint blocks it). They call core helpers.

## Shared helpers (always use these, never re-implement)
| Helper | File (under `src/core/`) | What it does | Spec |
|---|---|---|---|
| Login and sessions | `auth/login.ts`, `auth/session.ts`, `auth/current.ts` | `logIn()` (lockout, Active only), `getCurrentStaff()`, `setSessionCookie()`, `endCurrentSession()`; cookie `__Host-ibz_admin` | FR-ADM-001 |
| Passwords, tokens | `auth/password.ts`, `auth/tokens.ts` | `hashPassword()`/`verifyPassword()` (scrypt), `checkNewPassword()` (min 10); `newToken()`/`hashToken()` (32 bytes, SHA-256) | FR-ADM-001 |
| Staff accounts | `auth/staff.ts`, `auth/staff-links.ts` | `listStaff()`, `inviteStaff()`, `resendInvite()`, `disableStaff()`, `enableStaff()`, `sendPasswordReset()` (take the `requireRole("staff.manage")` result, check again, `audit()`, email after commit); `checkStaffLink()`, `acceptInvite()`, `resetPassword()`, `requestPasswordReset()` (single-use hashed `StaffToken`: invite 48 h, reset 1 h); `seedOwner()` | FR-ADM-001 to 004 |
| `requireRole()` | `auth/require-role.ts` | First line of every admin action, route and page: `await requireRole("credit.void")` (key from `PERMISSIONS`), or `requireRole()` for any Active staff. Throws `ForbiddenError` (`reason` `NO_SESSION` or `WRONG_ROLE`); a wrong role writes a DENIED `AuditLog` row. `authorize(token, key)` is the same check for tests; `assertRole(staff, key)` is the role half, for a core helper that checks the requireRole() result again and must log a refusal | FR-ROL-001 |
| `PERMISSIONS` | `auth/permissions.ts` | The 01 §4 matrix, one key per Approved row (e.g. `credit.void`, `money.refund`); `roleAllows()` | FR-ROL-001 |
| `audit()` | `audit.ts` | `audit(tx, { staffId, action, entityType, entityId?, before?, after? })`: one `AuditLog` row inside the caller's transaction | FR-ROL-002 |
| `applyStockMovement()` | `stock/apply-stock-movement.ts` | The only way to change stock: `applyStockMovement(tx, { variantId, change, reason, staffId, note?, shopSaleId?, orderId?, exchangeId?, holdId? })` inside `db.$transaction`. Throws `InsufficientStockError` / `InvalidStockMovementError`. Callers do their own `audit()`. A guard test fails on any other write to `Variant.stock` | FR-INV-001, FR-INV-002 |
| Adjust stock, stock page, waiting counts | `stock/adjust-stock.ts`, `stock/product-stock.ts`, `stock/waiting-counts.ts`, `stock/adjust-reasons.ts` | `adjustStock(actor, { variantId, reason, note?, change | newStock, expectedStock? })` (staff reasons only, Other needs a note, never below 0; `applyStockMovement()` + `audit()` "stock.adjust" in one transaction; a typed number is refused if the stock changed since `expectedStock`). `getProductStock(actor, productId)` (variants by colour then size: SKU, stock, enabled, waiting). `waitingCounts(variantIds)` (ACTIVE and DUE alerts per variant, counts only, never emails; caller checks `stock.alertCounts`). `ADJUST_REASONS` (labels, browser-safe) | FR-INV-006, FR-INV-002, FR-MKT-005 |
| Holds | `holds/` | Inside the caller's `db.$transaction`: `createHolds(tx, orderId, [{ variantId, quantity }])` (all or nothing, `ORDER_HOLD`, `expiresAt` = order `createdAt` + `HOLD_MINUTES` (10); throws `InsufficientStockError`), `releaseHolds(tx, orderId)` (`HOLD_RELEASED`), `convertHolds(tx, orderId)` (no stock change); each returns how many holds it settled, and a hold settles once (conditional update on `status = HELD`). `releaseExpiredHolds(now?)` runs its own transaction per order | FR-PAY-006, FR-INV-001 |
| Categories | `catalog/` | `categories.ts`: `listCategories()` (with product count), `createCategory()`, `renameCategory()`, `deleteCategory()` (refused while it has products), all taking the `requireRole("categories.manage")` result. No server-only code: `size-lists.ts`, `category-code.ts`, `slug.ts` (`slugify()`), `launch-categories.ts` | FR-CAT-001, 002, 012, 019 |
| Fits | `catalog/fits.ts` | `listFits()` (with product count), `addFit()`, `renameFit()`, `deleteFit()` (refused while a product uses it), all taking the `requireRole("fits.add")` result; `findOrCreateFit(name)` (no session, for the import; matched ignoring capitals, says if `created`) | FR-CAT-010 |
| Products | `catalog/products.ts`, `sku.ts`, `option-types.ts` | `listProducts()`, `getProduct()`, `getProductFormChoices()`, `createProduct(actor, input, { onCreated? })` (Draft; `"system"` as actor for the import; `onCreated(tx, productId)` runs in its transaction), `updateProduct()` (price change writes `PriceChange` + `audit()`), `setVariantEnabled()`. Variants are never deleted; new ones start at stock 0. SKUs follow colour renames while `publishedAt` is null (DEC-180): publishing sets it once, nothing clears it. No server-only code: `colourCode()`, `buildSku()`, `ensureColourType()` | FR-CAT-004 to 006, 011, 012, 019, FR-ADM-010 |
| Stock import | `catalog/import/` | `checkImportRows(rows)` (plain rows in, `{ products, refused }` out, writes nothing), `importProducts(rows)` (Draft products as System, `INITIAL_IMPORT` movement per variant in the product's transaction, a colour and size with no row switched off (DEC-183); report of loaded, refused rows, fits created). File reading only in `scripts/import-stock.ts` (`npm run import:stock -- <file.xlsx>`) | FR-INV-011 |
| Publish and Hide | `catalog/publish.ts` | `publishProduct()` (refused while a colour on the product has no photo, naming each; sets `publishedAt` once), `unpublishProduct()` (Hide: back to Draft); both `audit()`. `listProducts(actor, { status })` filters | FR-CAT-011, FR-CAT-008 |
| Price changes | `catalog/price-changes.ts` | `listPriceChanges(actor, { productId? })` (newest first, with product and staff names), `listPriceChangeProducts()`. Owner only: `assertRole("prices.history")` | FR-ADM-010 |
| Photos per colour | `catalog/photos.ts` | `listProductPhotos()`, `addProductPhotos()` (max 6 per colour, all or none), `reorderProductPhotos()`, `removeProductPhoto()`; `readPhotoFile()` (a form field), `deleteStoredFile()` (after commit, never throws); `coloursWithoutPhotos()`, `listingPhotoFor(colourIds, photos)` (first colour that has a photo, else null) | FR-CAT-008 |
| Size charts | `catalog/size-charts.ts` | `sizeChartFor(product)` (own chart's `{ key, width, height }`, else category's, else null; select all three columns), `listCategorySizeCharts()`, `getProductSizeChart()`, `setCategorySizeChart()`, `setProductSizeChart()`, `removeSizeChart()`; at least 750 px wide | FR-CAT-009 |
| Shop navigation | `shop/` | `categories.ts`: `listShopCategories()` (`{ id, name, slug }`, only categories with a Published product, menu order, never cached). `paths.ts` (no server-only code): `categoryPath(slug)`, `productPath(slug)`; link through these | FR-CAT-002 |
| Credit | `credit/` (P1/P6) | Hold, take, release, restore, issue, void | FR-CRD-001 to 006 |
| Email adapter | `email/` | `sendEmail()` with outbox and dedupe (call it after the transaction commits), `retryEmails()`, `emailLayout()`, `escapeHtml()`. SMTP, Mailpit locally | FR-ORD-008 |
| Storage adapter | `storage/` | `storage().put(path, bytes, contentType)` returns `{ key, width, height }`; `url(key, { width? })`; `delete(key)`. Save only key, width, height (`ProductPhoto.sizes` = `{}`). Refuses over 5 MB and non JPG/PNG/WEBP with `StorageError`. Cloudinary if `CLOUDINARY_URL`, else `<repo>/uploads` (tests, CI). Show with `<Image src={storage().url(key)} width height sizes>`; `storage/image-loader.ts` adds the width. `storage/limits.ts` (5 MB, types) is safe in the browser | NFR-STOR-001, NFR-PERF-003 |
| `withCronSecret()` | `cron/guard.ts` | Guards cron routes | NFR-TECH-001 |
| `db` | `db.ts` | The one Prisma client (server-only) | |
| `env()` | `env.ts` | Checked env vars; checked at start-up | |
| `formatLKR()`, `assertLKR()` | `money.ts` | Whole-LKR money | |
| `Button` | `src/ui/button.tsx` | Primary and secondary buttons (11 §6.1) | DES-010 |
| `TextField`, `Select`, `Textarea` | `src/ui/text-field.tsx`, `select.tsx`, `textarea.tsx` | Label, 48 px field, 16 px text, error under the field (11 §5.9) | DES-091 |
| `ConfirmDialog` | `src/ui/confirm-dialog.tsx` | "Are you sure?" box before an action that cannot be undone; open with `ref.current.showModal()` | 11 §6.4 |
| `ImageUpload` | `src/ui/image-upload.tsx` | One image with preview, type and size check, its own form and submit button; `children` are hidden inputs, the file arrives as `photo` | FR-CAT-008, 009 |
| `NoPhotoBox` | `src/ui/no-photo-box.tsx` | The plain 4:5 box for a colour without photos: gallery, colour thumbnail, listing card (P3a) | FR-CAT-008 |
| `SizeChartImage` | `src/ui/size-chart-image.tsx` | A chart with its saved width and height, so its space is reserved; also for the P3a Size guide | FR-CAT-009 |
| `AdminNav` | `src/ui/admin-nav.tsx` | Catalog links; Price changes for the Owner. Rendered by `admin/(staff)/layout.tsx` | FR-ADM-011 |

## Routes
| Route | File | What | Who |
|---|---|---|---|
| `/` | `src/app/(shop)/page.tsx` | M0 token check page (replaced in P3a) | Anyone |
| every customer page | `src/app/(shop)/layout.tsx`, `_components/` | Announcement bar, header, phone menu, footer, `not-found.tsx`. Pages render their own `<main>`. Mark a hero `data-hero`: the layout pulls it up under the header, which is transparent over it on `/` only. Placeholder wording and contacts: `_components/shop-content.ts` | Anyone |
| `/admin` | `src/app/admin/(staff)/page.tsx` | Placeholder home: name, role, Log out (replaced in P7) | Staff |
| `/admin/login` | `src/app/admin/login/` | Login form and action; `?password=set` note, Forgot password link | Anyone |
| `/admin/categories` | `src/app/admin/(staff)/categories/` | Category list, Add, Rename, Delete | Staff |
| `/admin/products`, `/new`, `/[id]` | `src/app/admin/(staff)/products/` | Product list (`?status=draft\|published`), add, edit. `[id]/page.tsx` has one component per section from `_components/` | Staff |
| `/admin/products/[id]/stock` | `src/app/admin/(staff)/products/[id]/stock/` | A product's stock: per variant stock and waiting count, Adjust stock (- and +, typed number, reason). Linked from the product page. p3b-02 adds the Stock history link | Staff |
| `/admin/price-changes` | `src/app/admin/(staff)/price-changes/` | Price change history, whole store or `?product=<id>`; linked from the product page | Owner |
| `/admin/size-charts` | `src/app/admin/(staff)/size-charts/` | A chart per category: upload, replace, remove. `admin/_components/` has `RemoveImageButton` (asks first) | Staff |
| `/admin/settings/staff` | `src/app/admin/(staff)/settings/staff/` | Staff list, Add staff member, Resend invite, Disable, Re-enable, Send password reset | Owner |
| `/admin/invite/[token]`, `/admin/reset-password/[token]`, `/admin/forgot-password` | same folders under `src/app/admin/` | Set a password from an emailed link (form in `_components/`); Forgot password gives the same answer for any email | Anyone with the link |
| `/api/uploads/*` | `src/app/api/uploads/[...key]/route.ts` | Local disk photos (tests, CI); 404 with Cloudinary | Anyone |

## Cron routes (`src/app/api/cron`; also listed in `scripts/dev-cron.sh`)
| Route | What | How often |
|---|---|---|
| `/api/cron/release-holds` | Releases expired stock holds (`releaseExpiredHolds()`). P5 adds setting the order to Expired, P6 the credit holds | Every minute |
| `/api/cron/retry-emails` | Resend queued emails | Every 5 minutes |
| `/api/cron/send-alerts` (P9) | Back-in-stock sending | Every 5 minutes |
| `/api/cron/expire-alerts` (P9) | 90-day alert expiry | Daily |

## Test helpers
- Unit and integration tests: `src/**/*.test.ts`, helpers in `src/core/test/` (`vitest.config.ts`; `server-only` is stubbed, `.env.local` is loaded by `test/load-env.ts`). Concurrency tests use the docker Postgres (`DATABASE_URL`), never mocks.
- `createTestStaff()`/`deleteTestStaff()` in `src/core/test/staff.ts`: staff with a known password, any role/status; delete also removes their sessions, tokens, emails and audit rows. `testOwner()` (the Active Owner, or a new one: delete only if `created`), `createTestSession()` (cookie value). Works in Vitest and Playwright.
- `createTestOrder({ createdAt? })`/`deleteTestOrders(ids)` in `src/core/test/order.ts`: a minimal Awaiting payment order (no lines) on a test district; delete also removes its holds and linked stock movements (call before `deleteTestVariants()`). `createTestVariant({ stock })`/`deleteTestVariants()` in `src/core/test/variant.ts`: a Draft product with one variant; starting stock goes in as an `INITIAL_IMPORT` movement. `createTestCategory()`/`deleteTestCategories(ids)`/`freeTestCode()` in `src/core/test/category.ts` (delete also removes its products). `createTestProduct({ sizes, colours })`/`deleteTestProducts(ids?)` in `src/core/test/product.ts` (delete also removes alerts and Variant audit rows; call before deleting their categories). `createTestPhoto({ productId, colour? })` in `src/core/test/photo.ts`: a `ProductPhoto` row with a fake key, no upload. `testPng(width, height)` in `src/core/test/png.ts`.
- Tests always store photos on local disk (`test/load-env.ts`, `playwright.config.ts`), but a dev server that is already running keeps its `.env.local` settings.
