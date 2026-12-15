title: p3b-02 Stock history page (FR-INV-002)
labels: phase:p3b
---
**Goal:** Staff open a product's stock history on its own page and filter it by variant and reason.

**Spec (v0.38):** `scripts/spec.sh FR-INV-002 08:4 01:4`

**Scope:**
- Core `listStockMovements(actor, { productId, variantId?, reason?, cursor? })` in `src/core/stock/history.ts`: newest first, with SKU, change, before and after, reason, who ("System" when `staffId` is null), when, link (shop sale ID, order number `IB-…`, exchange ID, receipt ID once p3b-06 adds it), note. Paged.
- Page `/admin/products/[id]/stock/history` (both roles), read only, filters for variant and reason, linked from the p3b-01 stock page.

**Not in scope:** showing history inline on the stock page or the work page (FR-INV-002 says never), editing movements (never).

**Constraints:**
- Invariant 1: `requireRole("stock.history")` on page and helper.
- Read only: no action on this page writes anything.
- Admin at 360 px without sideways scrolling: the table turns into stacked rows on a phone.

**Touches shared files:** changes the p3b-01 stock page (fills the Stock history link).

**Acceptance (tests named with these IDs):**
- [ ] FR-INV-002: movements show newest first with before and after, reason, who and when
- [ ] FR-INV-002: a movement with no staff shows "System"; a shop sale movement shows its shop sale ID
- [ ] FR-INV-002: filtering by variant and by reason narrows the list
- [ ] E2E: FR-INV-002 from the stock page open Stock history and filter by reason

**Depends on:** p3b-01

**Human check:** none
