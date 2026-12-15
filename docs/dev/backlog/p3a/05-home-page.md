title: p3a-05 Home page: hero, New in, category tiles, brand strip (DES-020, DES-022, FR-CAT-015)
labels: phase:p3a
---
**Goal:** The home page shows the hero, the 12 newest products, one tile per category and the black brand strip.

**Spec (v0.38):** `scripts/spec.sh 11:5.2 11:3.1.1 11:7 FR-CAT-015 DES-021`

**Scope:**
- Replace the M0 token page at `src/app/(shop)/page.tsx`.
- Hero (DES-020, DES-021: photo only, no video), marked `data-hero` so the p3a-01 header goes transparent over it. No client photos yet: the black-hero fallback (11 §7) with white headline, champagne eyebrow and 40 x 1 px rule.
- "New in": up to 12 newest Published products via `listShopProducts()` (no category) and `ProductCard`; swipe on phone, arrows on laptop; "View all" goes to the first category.
- Category tiles: one per category from `listShopCategories()`, black fallback until lifestyle photos arrive.
- Brand strip (DES-022).
- Home wording in `src/app/(shop)/_home/content.ts`, each item marked `// PLACEHOLDER (OQ-055)`.

**Not in scope:** header behaviour (p3a-01), photo upload for the hero or tiles (static assets; none supplied yet).

**Constraints:**
- Invariant 8 (DES-102): champagne only on black areas (eyebrow, rule, brand strip label and bullets), never on buttons or text on white.
- Open: home wording and photos wait on the client (OQ-055, OQ-059). Use the fallbacks and marked placeholders.
- NFR-PERF-003: photos below the screen lazy-load with reserved space.
- Invariant 9: no sideways scroll at 360 px (the carousel scrolls inside itself).

**Touches shared files:** none created. Uses `listShopProducts()`, `ProductCard` (p3a-03) and the header, `listShopCategories()` (p3a-01).

**Acceptance (tests named with these IDs):**
- [ ] FR-CAT-015: New in shows at most 12 Published products, newest first, no Drafts
- [ ] DES-022: the brand strip is black with champagne label; no champagne on any white area of the page
- [ ] DES-020: one tile per category with a Published product, each linking to its category page
- [ ] E2E: DES-011 at 360 px the header is transparent over the hero and white after scrolling; no sideways scroll

**Depends on:** p3a-01, p3a-03

**Human check:** look at the home page on a real phone and a laptop.
