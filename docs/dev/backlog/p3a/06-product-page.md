title: p3a-06 Product page: gallery, colour and size picking, sold out, size guide (FR-CAT-007, FR-CAT-008, FR-CAT-009, FR-CAT-011)
labels: phase:p3a
---
**Goal:** A customer opens a Published product, sees the photos of the chosen colour, picks a colour and size, sees sold-out sizes, and opens the size guide.

**Spec (v0.38):** `scripts/spec.sh FR-CAT-004 FR-CAT-005 FR-CAT-006 FR-CAT-007 FR-CAT-008 FR-CAT-009 FR-CAT-010 FR-CAT-011 11:5.5 11:6.5 11:6.6`

**Scope:**
- Core `getShopProduct(slug)` in `src/core/shop/product.ts`: Published only (else null), enabled colours with their photos, enabled sizes per colour with stock, fit, price, description, `sizeChartFor()`.
- Page `src/app/(shop)/products/[slug]/page.tsx` with its own `_components/`: gallery for the chosen colour (`NoPhotoBox` when none), colour thumbnails (6.5), size buttons (6.6) where sizes follow the chosen colour and a size with stock 0 shows Sold out and can't be chosen for the cart, name and price, fit, Size guide with `SizeChartImage` (hidden when there is no chart), sticky info column on laptop (DES-051), sticky bar on phones (DES-052).
- "Add to cart" button: with no size chosen it asks the customer to choose a size. The actual add is P4: until then the button with a size chosen does nothing beyond the check (leave a `// P4` note).
- A sold-out colour and size replaces Add to cart with "Notify me when back in stock"; the form behind it is p3a-07.
- `products/[slug]/not-found.tsx`: "Product not found" for a Draft or unknown slug (FR-CAT-011).

**Not in scope:** adding to the cart, cart drawer and "Added to cart" line (P4, DEC-142, DES-053), the Notify me form (p3a-07).

**Constraints:**
- Stock and price read per request, never `"use cache"`.
- Invariant 9: tap targets ≥ 44 px, no sideways scroll at 360 px. Invariant 8: selected states in black, never champagne.
- NFR-PERF-003: first photo loads eagerly, the rest lazy, reserved space.

**Touches shared files:** creates `src/core/shop/product.ts`. Uses `NoPhotoBox`, `SizeChartImage`, `sizeChartFor()`, `paths.ts` (p3a-01).

**Acceptance (tests named with these IDs):**
- [ ] FR-CAT-011: a Draft product's URL shows "Product not found"
- [ ] FR-CAT-007: Black / M stock 0 and White / M stock 3: with Black, M shows Sold out; with White, M can be chosen
- [ ] FR-CAT-007: tapping Add to cart with no size asks to choose a size
- [ ] FR-CAT-007: a sold-out variant shows "Notify me when back in stock" in place of Add to cart
- [ ] FR-CAT-008: choosing a colour shows that colour's photos; a switched-off colour or size isn't offered
- [ ] FR-CAT-009: Size guide shows the product's chart, else the category's, else no link
- [ ] E2E: FR-CAT-007 at 360 px pick colour and size, sold-out state, sticky bar

**Depends on:** p3a-01

**Human check:** pick colours and sizes on a real phone.
