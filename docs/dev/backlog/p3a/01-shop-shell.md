title: p3a-01 Shop shell: header, announcement bar, phone menu, footer (DES-010, DES-011, DES-012, DES-070, DES-080)
labels: phase:p3a
---
**Goal:** Every customer page has the I-BRANDZ header, announcement bar, phone menu and footer, with the category links read from the database.

**Spec (v0.38):** `scripts/spec.sh 11:2 11:3 11:5.1 11:5.7 11:5.8 11:6 11:11 FR-CAT-002 DES-103`

**Scope:**
- `src/app/(shop)/layout.tsx` with the shop components under `src/app/(shop)/_components/`: announcement bar (DES-012, close X hides it for the browser session), header (DES-010), phone menu (DES-080), footer (DES-070), and a generic shop `not-found.tsx`.
- Core `listShopCategories()` in `src/core/shop/categories.ts`: categories that have at least one Published product, in admin order (FR-CAT-002: an empty category is hidden from navigation). Used by header, phone menu and footer.
- Core `src/core/shop/paths.ts` (no server-only code): `categoryPath(slug)` = `/shop/<slug>`, `productPath(slug)` = `/products/<slug>`. Every later p3a issue links through these.
- Header transparent mode (DES-011): on `/` only, transparent with the white wordmark while an element marked `data-hero` is on screen, then white with black text (200 ms fade). p3a-05 adds the hero; this issue builds the behaviour and tests it with a stub element.
- Cart bag icon with a count of 0 (the cart arrives in P4). "Track order" / "Track my order" link to `/track` (OQ-012 approved; the page arrives in P5). Policy links to `/refund-policy`, `/privacy-policy`, `/terms` (pages arrive in P7).
- Footer newsletter block: title and an empty slot only; the form is p3a-02.
- All placeholder content (announcement text, contacts, social links) in one file `src/app/(shop)/_components/shop-content.ts`, each marked `// PLACEHOLDER (OQ-055/OQ-058)`.

**Not in scope:** footer sign-up form (p3a-02), home page content (p3a-05), cart drawer and real bag count (P4), Track my order and policy pages (P5, P7), **Cookie settings link** (P9, CR-011).

**Constraints:**
- Invariant 8: black is `#141414`; champagne only on black areas (announcement bar text is allowed). Tokens only from 11.
- Invariant 9: no sideways scroll at 360 px, tap targets ≥ 44 px.
- Invariant 7: no search bar, no account icon.
- Open: logo, contacts, social links wait on the client (OQ-055, OQ-058, OQ-059). Use the text wordmark "I-BRANDZ" (DES-103) and clearly marked placeholders.
- All DES items in 11 are Approved as a set (DEC-153), despite the "Proposed" labels.
- Category data is read per request (no `"use cache"`), so a newly published product's category appears straight away.

**Touches shared files:** creates `src/app/(shop)/layout.tsx`, `src/app/(shop)/_components/*` (header, footer, menu, announcement bar, `shop-content.ts`), `src/core/shop/categories.ts`, `src/core/shop/paths.ts`.

**Acceptance (tests named with these IDs):**
- [ ] FR-CAT-002: a category with no Published product is not in the header, menu or footer; publishing one adds it
- [ ] DES-010: header shows category links, centred wordmark, bag icon; no search bar
- [ ] DES-012: closing the announcement bar hides it for the session
- [ ] DES-011: on `/` the header is transparent over a `data-hero` element and turns white after scrolling past it; on other pages it is always white
- [ ] E2E: DES-080 at 360 px the menu opens and closes, lists the categories, and the page has no sideways scroll

**Depends on:** none

**Human check:** look at the header, menu and footer at 360 px and on a laptop.
