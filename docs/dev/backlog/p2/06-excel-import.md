title: p2-06 First stock import from Excel (FR-INV-011, FR-CAT-012, FR-CAT-019)
labels: phase:p2,risk:high
---
**Goal:** A script loads the client's Excel sheet into Draft products with variants, SKUs and starting stock, and reports every row it couldn't load.

**Spec (v0.37):** `scripts/spec.sh FR-INV-011 FR-CAT-012 FR-CAT-019 FR-INV-002 DEC-150`

**Scope:**
- Core `src/core/catalog/import/`: `checkImportRows(rows)` (returns good products and bad rows with reasons) and `importProducts(rows)`, separate from file reading, so an admin button could call them later (design constraint).
- Products are created through the p2-03 create function as Draft, staff as `null` (System).
- Starting stock: one `applyStockMovement()` per variant with reason `INITIAL_IMPORT`, in the same transaction as the product.
- Script `scripts/import-stock.ts` plus an npm script: reads the .xlsx (columns: product name, category, fit, price, colour, size, quantity), prints loaded products and every refused row with its reason.
- Row checks are in FR-INV-011 (DEC-175): read them with `scripts/spec.sh FR-INV-011`. Rows belong to one product when names match ignoring capitals and extra spaces.
- A fit that isn't in the list is created, matched ignoring capitals, and listed in the report (DEC-176).
- If any row of a product is refused, none of that product's rows load; the report lists all of them with the reason. Other products still load (DEC-177).
- Colour codes come from the p2-03 `sku.ts` function (DEC-174); don't write a second version.
- Can be re-run on a clean database.

**Not in scope:** an admin Import button (DEC-150: add-on on request only, do not build). Photos, size charts, publishing.

**Constraints:**
- Invariant 2: stock only through `applyStockMovement()`. Invariant 5: whole LKR.
- The earlier blocking questions are answered in the spec (v0.34): row checks DEC-175, unknown fit DEC-176, colour code DEC-174, whole product refused DEC-177.

**Touches shared files:** `package.json` (one Excel reader dependency and the npm script). Uses `src/core/test/product.ts` (p2-03), `src/core/test/fit.ts` (p2-02), `src/core/test/category.ts` (p2-01).

**Acceptance (tests named with these IDs):**
- [ ] FR-INV-011: a good sheet makes Draft products, one variant per colour and size, with SKUs and stock equal to the quantity
- [ ] FR-INV-011: each variant has one `INITIAL_IMPORT` movement with staff `null`; quantity 0 makes no movement
- [ ] FR-INV-011: unknown category, missing price, size outside the size list and a duplicate row are each reported with the row number and reason and none of that product's rows are loaded (DEC-177)
- [ ] FR-INV-011: `checkImportRows()` works without the script or a file (called on plain rows)
- [ ] FR-INV-011 (DEC-176): fit "oversized" with no such fit creates it once; a second product with "Oversized" reuses it; the report lists it
- [ ] FR-INV-011 (DEC-175): price 0, a name over 100 characters, an empty colour and a category that doesn't exist are each refused

**Depends on:** p2-02, p2-03

**Human check:** run the script on the client's real sheet against a fresh local database and read the report.

**Answers:**
- Missing combinations: switched off (DEC-183). Import details accepted (DEC-184).
