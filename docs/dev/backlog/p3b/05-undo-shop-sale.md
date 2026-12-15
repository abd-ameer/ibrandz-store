title: p3b-05 Undo a shop sale within 10 minutes (FR-INV-003)
labels: phase:p3b,risk:high
---
**Goal:** The person who saved a shop sale, or the Owner, can undo it within 10 minutes, putting the stock back.

**Spec (v0.38):** `scripts/spec.sh FR-INV-003 DEC-188 01:4`

**Scope:**
- Core `undoShopSale(actor, shopSaleId)` in `src/core/stock/shop-sale.ts`: allowed only within 10 minutes of `createdAt`, only for the saver or the Owner (`assertRole` plus the saver check; a refused Store Manager writes a DENIED audit row), only once (conditional update on `undoneAt IS NULL`, sets `undoneAt`, `undoneById`); one SHOP_SALE_UNDONE movement per line through `applyStockMovement()`; `audit()`.
- Core `listRecentShopSales(actor)`: sales saved in the last 10 minutes and not undone; a Store Manager sees only their own, the Owner sees all.
- On `/admin/stock/shop-sale`: Undo on the confirmation after Save, plus a "Last 10 minutes" list with Undo, so the Owner can undo someone else's sale.

**Not in scope:** undoing a sale with a clash line (p3b-07 decides what Undo does there), corrections after 10 minutes (Adjust stock, p3b-01).

**Constraints:**
- Invariant 2: only `applyStockMovement()`. Undoing twice at once puts the stock back once (test on real Postgres).
- Invariant 1: `requireRole("stock.shopSale")`, then the saver-or-Owner rule in the helper (see the comment on `stock.shopSale` in `permissions.ts`). Hiding the button is not the check.
- Any sale still inside its 10 minutes can be undone by its saver or the Owner, not only the latest one (DEC-188, now in FR-INV-003).

**Touches shared files:** changes `src/core/stock/shop-sale.ts` and the shop sale page (p3b-04).

**Acceptance (tests named with these IDs):**
- [ ] FR-INV-003: saved 3 minutes ago, the saver taps Undo: both variants return to their earlier stock with SHOP_SALE_UNDONE movements
- [ ] FR-INV-003: after 10 minutes Undo is refused
- [ ] FR-INV-003 (DEC-188): the saver saved sale A then sale B within 10 minutes and can still undo sale A
- [ ] FR-INV-003: another Store Manager is refused (DENIED audit row); the Owner may undo it
- [ ] FR-INV-003: two Undos at once put the stock back once
- [ ] E2E: FR-INV-003 save a sale, Undo, stock is back

**Depends on:** p3b-04

**Human check:** none
