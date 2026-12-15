title: p3b-03 Low-stock threshold and low-stock lists (FR-ADM-007, FR-INV-012, FR-MKT-005)
labels: phase:p3b
---
**Goal:** Both roles can change the store's low-stock threshold, and core helpers list low-stock variants and sold-out variants with customers waiting, ready for the P7 work page.

**Spec (v0.38):** `scripts/spec.sh FR-ADM-007 FR-INV-012 FR-MKT-005 FR-ADM-005 01:4`

**Scope:**
- Core `getLowStockThreshold()` and `setLowStockThreshold(actor, n)` in `src/core/stock/low-stock.ts` (the one `StoreSettings` row; whole number ≥ 0; `audit()`).
- Core `listLowStock()` (stock from 1 to the threshold, e.g. "Black / M: 1 left") and `listSoldOutWaiting()` (stock 0 with active or due alerts, e.g. "White / L: 4 waiting", using `waitingCounts()`). Only enabled variants.
- Page `/admin/settings/stock` (both roles) with the threshold field. p3b-04 adds the nav link to it.
- Mark low-stock and sold-out rows on the p3b-01 stock page.

**Not in scope:** the work page that shows these lists (P7, FR-ADM-005), courier list and delivery fees in Settings (P5, P4).

**Constraints:**
- Invariant 1: `requireRole("stock.lowThreshold")` for the setting; `requireRole("stock.alertCounts")` for the waiting list. Invariant 4: `audit()` on the threshold change.
- Counts only, never emails (DEC-100).

**Touches shared files:** creates `src/core/stock/low-stock.ts`; changes the p3b-01 stock page.

**Acceptance (tests named with these IDs):**
- [ ] FR-ADM-007: with threshold 3, a variant with 3 is listed as low stock and one with 4 is not; 0 is sold out, not low stock
- [ ] FR-ADM-007: a Store Manager changes the threshold to 5; the change is audited
- [ ] FR-MKT-005: a sold-out variant with 4 active alerts is listed as "4 waiting"; one with none is not listed
- [ ] FR-INV-012: a switched-off variant is never listed

**Depends on:** p3b-01

**Human check:** none
