title: p3b-04 Record shop sale: search, colour-by-size grid, Save (FR-INV-003, FR-INV-001)
labels: phase:p3b,risk:high
---
**Goal:** Staff record a sale made in the physical shop for any number of variants and save it in one transaction that lowers stock.

**Spec (v0.38):** `scripts/spec.sh FR-INV-003 FR-INV-004 FR-INV-001 FR-INV-002 08:4 01:4`

**Scope:**
- Core `src/core/stock/stock-grid.ts`: `searchStockProducts(actor, q)` (from 2 characters, name or SKU) and `getStockGrid(actor, productId)` (colours as rows, sizes as columns, stock per box, switched-off as "-"). p3b-06 reuses both.
- Core `saveShopSale(actor, lines)` in `src/core/stock/shop-sale.ts`: one transaction, a `ShopSale` with lines, one `applyStockMovement()` per line (SHOP_SALE, `shopSaleId`), `audit()`. A line over the box's stock is capped with "Only 2 in stock". If stock changed since the grid was read and a line no longer fits, the whole save is refused, naming the variant.
- Shared admin component `src/app/admin/(staff)/_components/stock-grid.tsx`: search box, grid, tap adds 1, typed quantity, sale list with - / + / remove. p3b-06 reuses it.
- Page `/admin/stock/shop-sale` (both roles).
- `AdminNav`: a Stock group with Record shop sale, Receive stock (`/admin/stock/receive`, p3b-06) and Low-stock threshold (`/admin/settings/stock`, p3b-03).

**Not in scope:** Undo (p3b-05), the clash with an online order or hold (p3b-07: until then a line over stock is simply capped), Receive stock (p3b-06), price, payment or customer (never: not a till), barcode scanning (DEC-143).

**Constraints:**
- Invariant 2: only `applyStockMovement()`; concurrency test on real Postgres (two sales of the last piece at once: one saves, one is refused).
- Invariant 1: `requireRole("stock.shopSale")`. Invariant 4: `audit()`.
- Search covers Draft and Published products, because stock is one shared count (invariant 2) and imported products start as Draft. This is an admin lookup, not a shop search bar (invariant 7 is about the customer site).
- 360 to 375 px: no sideways scroll, tap targets ≥ 44 px (FR-INV-003 criterion).

**Touches shared files:** creates `src/core/stock/stock-grid.ts`, `src/core/stock/shop-sale.ts`, `admin/(staff)/_components/stock-grid.tsx`; changes `src/ui/admin-nav.tsx`.

**Acceptance (tests named with these IDs):**
- [ ] FR-INV-003: Black / M stock 4, add it twice plus Navy / 32 once, Save: Black / M is 2, Navy / 32 down 1, two SHOP_SALE movements (-2, -1) share one shop sale ID
- [ ] FR-INV-003: search shows matches from 2 characters; switched-off boxes show "-"
- [ ] FR-INV-003: a line over stock (no order or hold involved) is capped with "Only 2 in stock"
- [ ] FR-INV-001: two sales of the last piece at once: one saves, the other is refused and nothing of it is saved
- [ ] E2E: FR-INV-003 at 375 px search, tap boxes, Save, no sideways scroll

**Depends on:** none

**Human check:** record a sale on a real phone.
