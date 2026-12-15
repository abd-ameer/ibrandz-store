title: p3a-03 Category page with product cards and Load more (FR-CAT-013, FR-CAT-018, FR-CAT-011)
labels: phase:p3a
---
**Goal:** A customer opens a category and sees its Published products as cards, newest first, sold-out products last, 24 at a time.

**Spec (v0.38):** `scripts/spec.sh FR-CAT-013 FR-CAT-018 FR-CAT-011 FR-CAT-015 FR-CAT-004 DEC-155 11:5.3 11:5.4 NFR-PERF-003`

**Scope:**
- Core `listShopProducts({ categoryId?, sort?, offset, limit })` in `src/core/shop/listing.ts`: Published products only; for each, name, price, slug, listing photo (`listingPhotoFor()`), second photo for laptop hover, swatches (only when every enabled colour has one, DEC-155, else "N colours"), sold-out flag. Sold out = no stock in any enabled variant; sold-out products sort after the rest. This issue builds the Newest sort (by `publishedAt`); p3a-04 adds the other sorts and filters to the same helper. `categoryId` optional so the home page can reuse it.
- Shared `src/ui/product-card.tsx` (DES-040): whole card is one link to `productPath()`, 3:4 image box, `NoPhotoBox` when there is no photo, Sold out badge, lazy-loaded image with reserved space.
- Page `src/app/(shop)/shop/[slug]/page.tsx`: category chips (DES-031), grid, "Load more" secondary button loading the next 24 (DES-030), empty state "Nothing here yet" (5.3.2), skeleton cards while loading. Unknown slug: 404.

**Not in scope:** filters, the other sorts and the Filter and Sort drawer (p3a-04), home page (p3a-05), product page (p3a-06).

**Constraints:**
- FR-CAT-011: Draft products never appear in listings.
- Stock and price are read per request, never inside `"use cache"` (architecture §5).
- Invariant 7: no colour filter, no search bar. Invariant 8: badges and prices never in champagne. Invariant 9: no sideways scroll at 360 px.
- NFR-PERF-003: listing photo under 150 KB, `sizes` set, lazy below the screen.

**Touches shared files:** creates `src/core/shop/listing.ts`, `src/ui/product-card.tsx`. Uses `paths.ts` from p3a-01 and test helpers `product.ts`, `photo.ts`, `category.ts` from P2.

**Acceptance (tests named with these IDs):**
- [ ] FR-CAT-013: 30 Published products show 24, Load more shows the other 6; Draft products are never listed
- [ ] FR-CAT-018: a product with 0 stock in every enabled variant shows a Sold out badge and comes after products with stock
- [ ] FR-CAT-015: default order is newest `publishedAt` first
- [ ] FR-CAT-004 (DEC-155): dots show only when every colour has a swatch, otherwise "3 colours"
- [ ] FR-CAT-011: publishing a product makes it appear on its category page straight away
- [ ] E2E: FR-CAT-013 open a category at 360 px, tap Load more, open a card

**Depends on:** p3a-01

**Human check:** none
