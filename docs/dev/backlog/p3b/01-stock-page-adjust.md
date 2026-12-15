title: p3b-01 Product stock page and Adjust stock (FR-INV-006, FR-INV-002, FR-MKT-005)
labels: phase:p3b,risk:high
---
**Goal:** Staff open a product's stock page, see every variant's stock and back-in-stock waiting count, and change a variant's stock with a reason.

**Spec (v0.38):** `scripts/spec.sh FR-INV-006 FR-INV-002 FR-INV-001 FR-MKT-005 FR-ADM-005 08:4 01:4`

**Scope:**
- Core `getProductStock(actor, productId)` in `src/core/stock/product-stock.ts`: variants by colour and size with stock, enabled flag, SKU and waiting count.
- Core `waitingCounts(variantIds)` in `src/core/stock/waiting-counts.ts`: number of ACTIVE and DUE alerts per variant. **Counts only, never emails** (DEC-100). p3b-03 and P7 reuse it.
- Core `adjustStock(actor, { variantId, newStock | change, reason, note? })`: staff reasons only (New stock arrived, Stock count correction, Damaged or lost, Returned item back in stock, Other); Other needs a note; goes through `applyStockMovement()` and `audit()` in one transaction; a decrease below 0 is refused.
- Page `/admin/products/[id]/stock` (both roles): a row per variant with - and +, a typed number, a reason select and Save. A "Stock" link from the product edit page, and an empty "Stock history" link slot for p3b-02.

**Not in scope:** stock history page (p3b-02), low-stock threshold and lists (p3b-03), Record shop sale and Receive stock screens (p3b-04, p3b-06), back-in-stock sending when stock goes up from 0 (P9, CR-011: only P9 issues build it).

**Constraints:**
- Invariant 2: only `applyStockMovement()`; concurrency test on real Postgres (two adjustments at once never go below 0).
- Invariant 1: `requireRole("stock.adjust")` on the page and action; `requireRole("stock.alertCounts")` for counts. Invariant 4: `audit()` on every change.
- FR-INV-002 reason list is the frozen `StockReason` enum: use it as is. System reasons (Shop sale, holds, Exchange replacement, Order cancelled, Initial import) are never offered here.
- Admin works at 360 px without sideways scrolling, tap targets ≥ 44 px (FR-ADM-005).

**Touches shared files:** creates `src/core/stock/product-stock.ts`, `src/core/stock/waiting-counts.ts`; changes the product edit page (`products/[id]/_components/`) to add the Stock link.

**Acceptance (tests named with these IDs):**
- [ ] FR-INV-006: White / L from 5 to 3 with no reason is not saved and shows "Choose a reason"
- [ ] FR-INV-006: saved with "Damaged or lost", a -2 movement with the staff member's name and an audit row
- [ ] FR-INV-006: Other without a note is refused; a decrease below 0 is refused
- [ ] FR-INV-001: two adjustments at once on stock 1 (each -1) leave 0, one refused
- [ ] FR-MKT-005: the page shows "4 waiting" for a variant with 4 active alerts and never shows an email
- [ ] E2E: FR-INV-006 at 360 px adjust a variant with a reason

**Depends on:** none

**Human check:** none
