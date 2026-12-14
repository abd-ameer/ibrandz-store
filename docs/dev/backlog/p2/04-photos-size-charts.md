title: p2-04 Photos per colour and size charts (FR-CAT-008, FR-CAT-009, NFR-PERF-003)
labels: phase:p2
---
**Goal:** Staff can upload, order and remove up to 6 photos per colour, and upload a size chart image per category or per product.

**Spec (v0.34):** `scripts/spec.sh FR-CAT-008 FR-CAT-009 NFR-PERF-003 NFR-STOR-001 08:4`

**Scope:**
- Core `src/core/catalog/photos.ts`: `addProductPhotos()`, `reorderProductPhotos()`, `removeProductPhoto()`. Max 6 per colour (checked in code), JPG/PNG/WEBP, 5 MB each.
- Core `src/core/catalog/size-charts.ts`: `setCategorySizeChart()`, `setProductSizeChart()`, `removeSizeChart()`, and `sizeChartFor(product)` (product chart, else category chart, else none) for P3a.
- All files go through the storage adapter; save only key, width and height. Removing a photo or chart deletes the stored file after the transaction commits.
- Product edit page: a photos section per colour (`_components/`), and a product size chart section.
- Page `/admin/size-charts`: each category with its chart, upload or replace, remove.
- Shared `src/ui/image-upload.tsx`: file input with preview, accepted types, size error, 44 px targets.
- Test helper `src/core/test/photo.ts`: `createTestPhoto()` that inserts a `ProductPhoto` row with a fake storage key (no upload). p2-05 uses it.

**Not in scope:** the customer gallery and Size guide panel (P3a). The publish check on photos (p2-05).

**Constraints:**
- Invariant 10: photos only through `storage()`; never store URLs (DEC-162).
- NFR-PERF-003 is Approved: show admin thumbnails with `<Image>` using the storage loader, with width and height.
- Invariant 1: `requireRole()` first; both roles (01 §4).
- `next.config.ts` already allows 5 MB server action bodies (`experimental.serverActions.bodySizeLimit`). Upload through a server action. If you use a route handler instead, that limit does not apply and the 5 MB check must be done in the route itself.

**Touches shared files:** creates `src/ui/image-upload.tsx`, `src/core/test/photo.ts`. Uses `src/core/test/product.ts` (p2-03).

**Acceptance (tests named with these IDs):**
- [ ] FR-CAT-008: a 7th photo for one colour is refused; another colour can still take 6
- [ ] FR-CAT-008: a GIF or a file over 5 MB is refused with a message
- [ ] FR-CAT-008: photos keep the order staff set; removing one deletes its stored file
- [ ] FR-CAT-009: `sizeChartFor()` returns the product chart if set, else the category chart, else none
- [ ] E2E: FR-CAT-008 upload two photos to one colour and reorder them

**Depends on:** p2-03

**Human check:** upload a real phone photo with Cloudinary credentials set, and check the thumbnail.
