title: p2-03 Product form, sizes, colours and SKUs (FR-CAT-004, FR-CAT-005, FR-CAT-006, FR-CAT-012, FR-CAT-017, FR-CAT-019, FR-ADM-010)
labels: phase:p2
---
**Goal:** Staff can create and edit a Draft product with its fields, sizes and colours, and the system makes one variant with a fixed SKU for each size and colour, which staff can switch off.

**Spec (v0.34):** `scripts/spec.sh FR-CAT-004 FR-CAT-005 FR-CAT-006 FR-CAT-012 FR-CAT-017 FR-CAT-019 FR-ADM-010 DEC-155`

**Scope:**
- Core `src/core/catalog/products.ts`: `listProducts()`, `getProduct()`, `createProduct()`, `updateProduct()`, `setVariantEnabled()`. Written so the p2-06 import can call the same create function without a staff session (system as "who").
- Core `src/core/catalog/sku.ts`: builds `{category code}-{4-digit product no}-{colour code}-{size code}` in `OptionType.position` order, stored once on `Variant.sku`, never recomputed after a rename.
- Fields from FR-CAT-004: name (1 to 100), category, price (whole LKR > 0, `assertLKR()`), fit, description (plain text, up to 1,000). New products are Draft.
- Sizes: only the category's size list (FR-CAT-019), in preset order. Colours: name required, optional swatch colour (hex) per colour (DEC-155).
- Adding a size or colour creates the missing variants with stock 0 (no stock movement: stock doesn't change). Removing one switches its variants off; variants are never deleted. The variant grid lets staff switch single combinations off and on (FR-CAT-006). SKUs show on the admin product page.
- A price change on a saved product writes a `PriceChange` row (old, new, who, when) and an `audit()` row in the same transaction. Setting the first price on create is not a change.
- No Delete action anywhere for products (CR-016). Hide is built in p2-05.
- Pages `/admin/products` (list: name, category, price, status) and `/admin/products/new`, `/admin/products/[id]`. Build the edit page as `page.tsx` composing one component per section in `_components/` (details, sizes and colours, variants), so p2-04 and p2-05 each add their own section with one line in `page.tsx`.
- Shared `src/ui/textarea.tsx` (same field rules as `TextField`).
- Test helper `src/core/test/product.ts`: `createTestProduct({ sizes, colours })` / `deleteTestProducts()`.

**Not in scope:** stock counts and stock editing (P3b; the product form never writes stock). Photos and size charts (p2-04). Publish, Draft switch and price history view (p2-05). Deleting products (CR-016: products are never deleted, only hidden). Customer pages (P3a).

**Constraints:**
- Invariant 1: `requireRole()` first; both roles may create, edit and set prices (01 §4).
- Invariant 2: never write `Variant.stock`. The guard test from P1 must stay green.
- Invariant 4: every price change goes through `audit()`. Invariant 5: whole LKR integers.
- FR-CAT-017: no size or colour columns; use the option-type tables as in `docs/tech/data-model.md` §2.
- Colour code (DEC-174, FR-CAT-012): the first 3 letters of the colour name in capitals, letters only (Black BLA, Light Blue LIG). Unique within the product: on a clash the last letter becomes 2, then 3 (Light Grey LI2). Fewer than 3 letters: pad with X at the end. No letters at all: COL. Fixed once a variant uses it (the schema comment on `ProductOptionValue.code` still says "BLK"; update that comment, no migration). Put this in `sku.ts` so the p2-06 import uses the same function.
- Admin must work on a 360 px phone.

**Touches shared files:** creates `src/ui/textarea.tsx`, `src/core/test/product.ts`, `src/core/catalog/sku.ts`. Uses `src/ui/select.tsx` (p2-01).

**Acceptance (tests named with these IDs):**
- [ ] FR-CAT-004: a product with missing name, category, fit or price, or a price of 0, is refused with a message per field
- [ ] FR-CAT-011: a new product is saved as Draft
- [ ] FR-CAT-019: a T-shirts product is offered XS to 4XL; a Pants product 28 to 38; a size outside the list is refused
- [ ] FR-CAT-006: 2 colours × 3 sizes make 6 variants; a switched-off variant stays in the database with `enabled` false
- [ ] FR-CAT-012: SKU is `TSH-0042-BLA-M` style; renaming the colour or category keeps the SKU
- [ ] FR-CAT-012 (DEC-174): Light Blue and Light Grey on one product get LIG and LI2; Red gets RED
- [ ] FR-CAT-005: variants have no price of their own; changing the product price changes what every variant sells at
- [ ] FR-ADM-010: changing a saved product's price writes one `PriceChange` row and one audit row; creating a product writes none
- [ ] E2E: FR-CAT-006 create a product with two colours and two sizes, switch one off, see the SKUs

**Depends on:** p2-01, p2-02

**Human check:** the product form on a 360 px wide window.
