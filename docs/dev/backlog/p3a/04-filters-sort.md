title: p3a-04 Filter and Sort drawer (FR-CAT-014, FR-CAT-015, FR-CAT-019, FR-CAT-010)
labels: phase:p3a
---
**Goal:** On a category page the customer can filter by Size, Price range, Fit and In stock only, and sort by Newest, Price and Best selling.

**Spec (v0.38):** `scripts/spec.sh FR-CAT-014 FR-CAT-015 FR-CAT-019 FR-CAT-010 DEC-185 11:5.3`

**Scope:**
- Extend `listShopProducts()` (p3a-03) with filters (OR within one filter, AND across filters; size matches if any enabled colour has it; In stock only with a size means that size has stock in some colour) and sorts: Price low to high, Price high to low, Best selling (units in paid, non-cancelled orders of the last 90 days minus `removedQuantity`; ties by Newest). Sold-out products stay last in every sort.
- Core `listCategoryFilterOptions(categoryId)`: sizes used by the category's Published products in size-list order (FR-CAT-019), fits used by Published products.
- Filter and Sort drawer (11 §5.3.1, DES-032), state kept in the URL query so Load more and Back keep it. "No products match these filters" with Clear filters (5.3.2).
- Extend `src/core/test/order.ts`: `createTestOrder()` accepts `status`, `paidAt` and lines (`variantId`, `quantity`, `removedQuantity`) for the Best selling tests.

**Not in scope:** colour filter (never), search (never).

**Constraints:**
- Invariant 7: no colour filter, no search bar.
- Price range: two number boxes in whole LKR (invariant 5); ignore an empty box.
- Which orders count (DEC-185): status Paid, Packed, Shipped or Delivered, paid in the last 90 days. Removed lines, cancelled orders (any reason) and unpaid or expired orders do not count.
- Invariant 9: inputs 16 px, tap targets ≥ 44 px.

**Touches shared files:** changes `src/core/shop/listing.ts` (p3a-03) and `src/core/test/order.ts` (P1).

**Acceptance (tests named with these IDs):**
- [ ] FR-CAT-014: Size M + In stock only hides a product where M is sold out in every colour and shows one with M in stock in one colour
- [ ] FR-CAT-014: Fit = Slim lists only Slim products; S or M is OR, Size and Fit together is AND
- [ ] FR-CAT-014: price range 2000 to 3000 keeps only products in that range
- [ ] FR-CAT-015: Best selling counts only paid, non-cancelled orders of the last 90 days without removed items; ties fall back to Newest
- [ ] FR-CAT-019: the pants page offers waist numbers, only the ones its Published products use, in list order
- [ ] E2E: FR-CAT-014 at 360 px open the drawer, pick a size and a sort, the URL and the grid update

**Depends on:** p3a-03

**Human check:** none
