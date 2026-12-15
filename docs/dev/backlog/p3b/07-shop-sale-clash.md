title: p3b-07 Shop sale clash with an online order or hold (FR-INV-004, FR-INV-003)
labels: phase:p3b,risk:high
---
**Goal:** When a shop sale line asks for more pieces than the stock shows, staff see whether an unpacked online order or a live hold owns them and choose Keep for online order or Already sold in shop.

**Spec (v0.38):** `scripts/spec.sh FR-INV-004 FR-INV-003 FR-PAY-006 FR-INV-001 DEC-187 DEC-188`

**Scope:**
- Core `checkShopSaleClash(actor, variantId, quantity)` in `src/core/stock/shop-sale.ts`: finds **Paid** orders (not Packed, CR-019) with that variant and live HELD holds; when several could own the pieces, the newest loses them first: holds newest first, then Paid orders newest first (DEC-187); returns the order number or "paying right now", or none (then the p3b-04 cap applies).
- Extend `saveShopSale()`: a line with "Already sold in shop" is saved with `clashChoice`, takes only the stock that exists (stock stays ≥ 0), and in the same transaction creates a `MissingItemFlag` (SHOP_SALE_CLASH, variant, quantity) on the order with `clashOrderId`, or sets `Hold.soldInShopAt` with `clashHoldId`. "Keep for online order" drops the line; the rest of the sale still saves.
- The two messages from FR-INV-004 on the shop sale screen with the two buttons.

**Not in scope:** showing "Item missing" on the work page (P7), flagging the order when a marked hold's payment succeeds (P5), setting Item missing by hand, Remove missing item, Out of stock cancellation (P6, FR-INV-005).

**Constraints:**
- Invariant 2: stock never below 0; only `applyStockMovement()`; concurrency on real Postgres. Invariant 4: `audit()`.
- Several owners: the newest loses the piece, holds before Paid orders; each one named gets its own flag or hold mark (DEC-187).
- Undo of a clash line (DEC-188): extend `undoShopSale()` (p3b-05). If the order's "Item missing" flag (or the hold mark) is still open, clear it and leave stock unchanged; if staff already handled it (item removed or order cancelled), put the stock back +1 with SHOP_SALE_UNDONE.
- Tests need Paid orders with lines: use `createTestOrder()` with status and lines from p3a-04.

**Touches shared files:** changes `src/core/stock/shop-sale.ts` and the shop sale page (p3b-04, p3b-05). Uses `src/core/test/order.ts` as extended by p3a-04.

**Acceptance (tests named with these IDs):**
- [ ] FR-INV-004: Black / M at 0 because of Paid order IB-100023: the clash message names IB-100023
- [ ] FR-INV-004 (CR-019): two Paid orders own Black / M: the message names the newer one only
- [ ] FR-INV-004 (CR-019): Black / M at 0 because of a Packed order only: no order is named, the line is capped
- [ ] FR-INV-003 (DEC-188): undoing a clash line with an open flag clears the flag and leaves stock unchanged; with the order already handled, stock goes back +1
- [ ] FR-INV-004: "Already sold in shop" flags IB-100023 "Item missing: Black / M x1" and stock stays 0
- [ ] FR-INV-004: "Keep for online order" drops the line and changes nothing; the other lines still save
- [ ] FR-INV-004: a live hold gives "A customer is paying for this online right now (up to 10 minutes)"; "Already sold in shop" sets `soldInShopAt`
- [ ] FR-INV-004: with no order or hold, the line is capped with "Only 2 in stock"
- [ ] E2E: FR-INV-004 clash message, choose Already sold in shop, sale saves

**Depends on:** p3b-05, p3a-04

**Human check:** none
