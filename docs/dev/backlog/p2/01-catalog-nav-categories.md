title: p2-01 Catalog nav and categories (FR-CAT-002, FR-CAT-003, FR-CAT-012, FR-CAT-019)
labels: phase:p2
---
**Goal:** Staff can list, create, rename and (when empty) delete categories, each with a fixed 3-letter code and a size list, from a catalog section of the admin.

**Spec (v0.34):** `scripts/spec.sh FR-CAT-002 FR-CAT-003 FR-CAT-012 FR-CAT-019 08:4`

**Scope:**
- Core `src/core/catalog/categories.ts`: `listCategories()` (with product count), `createCategory()`, `renameCategory()`, `deleteCategory()`. Each takes the `requireRole()` result for the categories key in `PERMISSIONS`.
- Name: 1 to 40 characters, unique ignoring case. Code: 3 letters A to Z, unique, set at creation and never editable. Size list: one of the seeded presets (Tops, Waist), picked at creation.
- Delete is refused while the category has products, with a message giving the count.
- Page `/admin/categories`: list, Add category, Rename, Delete.
- Catalog nav for staff pages (not login, invite, reset or forgot-password): Products, Categories, Fits, Size charts, and Price changes (shown to the Owner only). Later P2 issues add the pages behind the links, not the links.
- Shared `src/ui/select.tsx` (label, 48 px, 16 px text, error under the field, like `TextField`).
- Test helper `src/core/test/category.ts`: `createTestCategory()` / `deleteTestCategories()`.
- Seed (`prisma/seed.ts`, safe to re-run): the three launch categories from FR-CAT-001: Shirts (SHR, Tops), T-shirts (TSH, Tops), Pants (PNT, Waist).

**Not in scope:** hiding empty categories from the shop navigation (P3a). Category size charts (p2-04). Products (p2-03).

**Constraints:**
- Invariant 1: `requireRole()` is the first line of every action and page. Both roles may manage categories (01 §4).
- Category code (DEC-173): the Add category form pre-fills the code with the first 3 letters of the name in capitals, letters only ("T-shirts" gives TSH). Staff can change it before saving. Exactly 3 letters A to Z, unique. Rename never changes it and there is no way to edit it after saving.
- Name uniqueness uses `Category.nameLower` (already `@unique`). Don't add a migration: P2 has no `schema` issue.
- Admin must work on a 360 px phone (CLAUDE.md).

**Touches shared files:** creates `src/ui/select.tsx`, `src/ui/admin-nav.tsx`, `src/core/test/category.ts`. Changes `prisma/seed.ts`, `src/app/admin/layout.tsx` (or adds a staff route-group layout) to show the nav.

**Acceptance (tests named with these IDs):**
- [ ] FR-CAT-002: a new category "Shorts" is returned by `listCategories()` straight away
- [ ] FR-CAT-002: "shorts" is refused when "Shorts" exists; names over 40 characters are refused
- [ ] FR-CAT-002: renaming keeps its products in it and keeps its code
- [ ] FR-CAT-002: deleting a category with products is refused and the message gives the count; an empty one is deleted
- [ ] FR-CAT-012: the code must be 3 letters, unique, and can't be changed after creation
- [ ] FR-CAT-012 (DEC-173): the suggested code for "T-shirts" is TSH and staff can change it before saving
- [ ] FR-CAT-001: after seeding, Shirts, T-shirts and Pants exist with codes SHR, TSH, PNT; seeding twice creates no duplicates
- [ ] FR-CAT-019: a new category must pick Tops or Waist
- [ ] E2E: FR-CAT-002 create and rename a category in `/admin/categories`

**Depends on:** none

**Human check:** the categories page and nav on a 360 px wide window.
