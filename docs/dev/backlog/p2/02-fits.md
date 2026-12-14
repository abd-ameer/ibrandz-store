title: p2-02 Fits (FR-CAT-010)
labels: phase:p2
---
**Goal:** Staff can add, rename and (when unused) delete fit values for the product form.

**Spec (v0.34):** `scripts/spec.sh FR-CAT-010 08:4`

**Scope:**
- Core `src/core/catalog/fits.ts`: `listFits()` (with product count), `addFit()`, `renameFit()`, `deleteFit()`, each taking the `requireRole()` result for the fits key in `PERMISSIONS`.
- Name 1 to 30 characters, unique ignoring case (`Fit.nameLower`). The duplicate message is exactly "This fit already exists".
- A fit used by any product can be renamed but not deleted.
- Page `/admin/fits`: list, Add fit, Rename, Delete. The nav link already comes from p2-01; this page works by URL without it.
- Test helper `src/core/test/fit.ts`: `createTestFit()` / `deleteTestFits()`.

**Not in scope:** the Fit filter on category pages (P3a). The client's full fit list (OQ-021): Slim and Regular are seeded, staff add the rest here.

**Constraints:**
- Invariant 1: `requireRole()` first in every action and page. Both roles may add fits (01 §4).
- Fit list is in `open-and-deferred.md`: it starts with Slim and Regular (already seeded), staff add more in the admin. Don't seed other fits.
- Admin must work on a 360 px phone.

**Touches shared files:** creates `src/core/test/fit.ts`.

**Acceptance (tests named with these IDs):**
- [ ] FR-CAT-010: an added fit "Oversized" is returned by `listFits()` straight away
- [ ] FR-CAT-010: adding "slim" when "Slim" exists is refused with "This fit already exists"
- [ ] FR-CAT-010: a fit used by a product can be renamed but deleting it is refused; an unused fit can be deleted
- [ ] E2E: FR-CAT-010 add a fit in `/admin/fits` and see the duplicate message

**Depends on:** none

**Human check:** none
