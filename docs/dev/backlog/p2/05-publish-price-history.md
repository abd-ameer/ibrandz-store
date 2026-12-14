title: p2-05 Draft and publish, price change history (FR-CAT-011, FR-CAT-008, FR-ADM-010)
labels: phase:p2,risk:high
---
**Goal:** Staff can publish a ready product and hide it again (move it back to Draft, with a confirm step), and the Owner can see price changes per product and for the whole store.

**Spec (v0.34):** `scripts/spec.sh FR-CAT-011 FR-CAT-008 FR-ADM-010 01:4`

**Scope:**
- Core `publishProduct()` and `unpublishProduct()` (new file `src/core/catalog/publish.ts`). Publish sets `publishedAt` the first time only.
- Publish is refused while any enabled colour has no photos, with a message naming each such colour (FR-CAT-008).
- Status section on the product edit page (`_components/`), and a Draft/Published filter on `/admin/products`.
- The button that moves a Published product to Draft is labelled **Hide**. It needs a confirm step (DEC-179): "This takes it off the website. Continue?" with **Hide** and **Cancel**. Publish needs no confirm.
- Update the comment on `products.manage` in `src/core/auth/permissions.ts`: products are never deleted (CR-016).
- Core `listPriceChanges({ productId? })` and page `/admin/price-changes` (whole store, newest first, filter by product) with a link from the product page. **Owner only.**

**Not in scope:** the "Product not found" page and the category page (P3a). "No longer available" in the cart (P4, FR-CHK-004). Deleting products (CR-016: never deleted, only hidden).

**Constraints:**
- Invariant 1: price history is Owner only (01 §4: Store Manager "No"). Check it with `requireRole()` on the page and in `listPriceChanges()`; hiding the link is not a check. This is why the issue is `risk:high`.
- Invariant 1 also for publish and unpublish (both roles).
- The publish check reads `ProductPhoto` rows directly; it doesn't import p2-04's photo functions. Tests use `createTestPhoto()` from p2-04.

**Touches shared files:** none created. Uses `src/core/test/product.ts` (p2-03) and `src/core/test/photo.ts` (p2-04).

**Acceptance (tests named with these IDs):**
- [ ] FR-CAT-011: publish moves Draft to Published; Hide moves it back; publishing again keeps the first `publishedAt`
- [ ] FR-CAT-011 (DEC-179): Hide then Cancel keeps the product Published; there is no Delete action
- [ ] FR-CAT-008: publish is refused when White has no photos and the message names White; a switched-off colour doesn't count
- [ ] FR-ADM-010: the Owner sees old price, new price, who and when, per product and for the whole store
- [ ] FR-ADM-010: a Store Manager is refused (`requireRole` throws, DENIED audit row) on the page and the helper
- [ ] E2E: FR-CAT-011 publish refused, add a photo row, publish succeeds

**Depends on:** p2-03, p2-04

**Human check:** none
