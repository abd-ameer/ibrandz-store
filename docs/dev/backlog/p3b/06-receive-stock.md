title: p3b-06 Receive stock with one receipt ID (FR-INV-007, FR-INV-002)
labels: phase:p3b,schema,risk:high
---
**Goal:** Staff enter a delivery across several products and save it once, adding stock with one receipt ID for every line.

**Spec (v0.38):** `scripts/spec.sh FR-INV-007 FR-INV-002 FR-INV-001 08:4 01:4`

**Scope:**
- Migration (`npm run db:migrate -- --name stock_receipt`): model `StockReceipt` (`id`, `staffId`, `createdAt`) and nullable `StockMovement.receiptId` with an index. FR-INV-007 asks for a receipt ID; the data model doesn't have one yet. Add `receiptId` to `applyStockMovement()`'s optional links and update `docs/tech/data-model.md` §3.
- Core `receiveStock(actor, lines)` in `src/core/stock/receive.ts`: one transaction, one `StockReceipt`, one NEW_STOCK movement per line with `receiptId`, `audit()`.
- Page `/admin/stock/receive` (both roles) using the p3b-04 grid component in "add" mode (tap adds 1 to the delivery, no stock cap).
- Show the receipt ID as the link in stock history (p3b-02).

**Not in scope:** the optional note for the whole receipt (marked Proposed in FR-INV-007: don't build). Making back-in-stock alerts due when stock goes up from 0 (P9 only, CR-011; the FR-INV-007 criterion about "3 alerts become due" is tested in P9).

**Constraints:**
- `schema`: the only migration in p3b. Don't run it in parallel with any other `schema` issue.
- Invariant 2: only `applyStockMovement()`. Invariant 1: `requireRole("stock.adjust")` (01 §4 groups Receive with Adjust). Invariant 4: `audit()`.
- The P1 guard test (no other writes to `Variant.stock`) must still pass.

**Touches shared files:** `prisma/schema.prisma` and a new migration; changes `src/core/stock/apply-stock-movement.ts` (one optional link), `src/core/stock/history.ts` (p3b-02) for the link. Uses `stock-grid.ts` and the grid component (p3b-04).

**Acceptance (tests named with these IDs):**
- [ ] FR-INV-007: White / M at 0, receive 5 and save: stock 5, one NEW_STOCK movement with a receipt ID
- [ ] FR-INV-007: a delivery of three products saves one receipt and three movements sharing its ID
- [ ] FR-INV-002: stock history shows the receipt ID as the link
- [ ] E2E: FR-INV-007 at 360 px receive two products in one Save

**Depends on:** p3b-02, p3b-04

**Human check:** none
