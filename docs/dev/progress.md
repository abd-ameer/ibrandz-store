# Status

Keep this under 30 lines. History lives in the PRs, not here.

| | |
|---|---|
| Phase now | P0 done (PR #1). Data model approved 2026-12-08, schema frozen. Next: merge PR #1, then `/plan-phase P1` |
| Spec version | v0.30 |
| Last updated | 2026-12-08 |

## Questions for Abdullah
- None open.

## Answered
- P2-04 (#25): the last photo of a colour can be removed after publishing (DEC-181). Size charts save width and height, at least 750 px wide (CR-018, DEC-182).
- Data model approved (2026-12-08); first migration in M0: OK. Photos: storage adapter as planned; local disk in development; production choice made with the host (OQ-043).
- `scripts/spec.sh 11:11`: fixed, it now matches `##` headings and deeper.
- Exchanges: one item per exchange request. Yes.
- Orders paid fully with credit store `paymentMethod = STORE_CREDIT`. Yes (FR-PAY-002 wording updated).
- P1-04 (#5) review, 2026-12-14 (DEC-168 to DEC-171; not yet in `docs/spec` on `dev`): a password reset ends the other sessions, Disable stops open invite and reset links, and the seed re-invites the Owner only while still Invited with no live link: all confirmed as built. Re-enabling someone who never set a password now sends a new invite in the same action (no Resend needed). A dead invite link shows "A newer invite was sent for this account" when a newer invite exists, otherwise "This invite has expired" (DEC-172; also not yet in `docs/spec` on `dev`). An invite cancelled by Disable, with no newer invite yet, shows the expired message.

## Differences from the spec
- p3a-01 (#40), choices the spec does not cover, for Abdullah to check: "Contact us" in the phone menu opens phone, WhatsApp and email inside the menu; closing the announcement bar is remembered in a session cookie (`ibz_announcement_closed`, no id), for the Privacy Policy list.
- P1-02 (#3): `requireRole()` takes a permission key (`requireRole("credit.void")`), not the spread role list shown in architecture §3, so a DENIED audit row names the action tried. `requireRole()` with no key = any Active staff.
- P2-01 (#22): Delete category asks for confirmation in a dialog (Abdullah, 2026-12-15). 11 has no dialog; it borrows the drawer's look (§6.4).
- P2-03 (#24), choices the spec does not cover, for Abdullah to check: a colour name has at most 40 characters; adding back a removed size or colour switches all its combinations on again, also ones switched off one by one before; after a move to a category with the other size list, the old variants stay switched off and cannot be switched on.
- p3b-01 (#47), choices the spec does not cover, for Abdullah to check: Save sends the new number together with the stock the page showed; if the stock changed meanwhile (a shop sale, a hold, another tab), nothing is saved and the row says "The stock changed to N while you were editing. Check it and save again." A reason that goes the other way (for example "Damaged or lost" with an increase, "New stock arrived" with a decrease) is refused with a message, following the FR-INV-002 direction column. The waiting count shows only when at least 1 person is waiting.
- p3a-03 (#42): an unknown category address shows "Page not found" with `noindex`, but the HTTP status is 200, not 404: with Cache Components, Next.js sends the headers before the page can look the slug up. A real 404 would need a `src/proxy.ts`. A card shows swatch dots and "N colours" together (as 11 §5.4 draws it); the dots only when every colour has a swatch.
- p3b-03 (#49): DEC-190 (Abdullah, 2026-12-15, approved; not yet in `decision-log.md`): the low-stock and "sold out with customers waiting" lists show Published products only; the product stock page still marks low and sold-out rows for every product. Choices the spec does not cover, for Abdullah to check: viewing the low-stock list needs `stock.adjust`; lists sort fewest left / most waiting first, then product name; saving the same threshold writes no audit row; "Low stock" and "Sold out" tags borrow the 11 §6.8 badge style.
- p3a-04 (#43): 21 undisclosed choices the spec left silent, reviewed and accepted as built (DEC-191, DEC-192, DEC-194; full list on the issue). Two corrected before merge: "Clear all" now applies immediately (DEC-193) and "Clear filters" on the empty state keeps the sort (DEC-195).
- p3a-02 (#41), choices the spec does not cover, for Abdullah to check: a sign-up refused by the limit shows "Too many sign-ups from this connection. Please try again later." (FR-MKT-007 gives no wording). An invalid email does not count towards the limit, only a valid-looking one does. The email check is plain (one "@", a dot in the domain, no spaces, at most 254 characters).
- p3a-02 (#41), for Abdullah to check: the footer sign-up answer for a visitor with JavaScript off comes back as a `#fragment` on the same page (`#footer-signup-joined`, `-invalid`, `-limited`), not a `?joined=` query. With Cache Components, anything read per request (a query, the category links, the header) reaches the page in a hidden block that only a script shows, so a query would never be visible without JavaScript. The three answers sit in the static footer HTML and CSS `:target` shows one. The Join post is still saved either way.
- p3a-06 (#45), choices the spec does not cover, for Abdullah to check: the p3a-03 gap (status 200 for an unknown address) is closed by `src/proxy.ts`, which sends a Draft or unknown `/products/[slug]` and an unknown `/shop/[slug]` to `/missing/product` and `/missing/category` (pages that call `notFound()` before streaming, so the status is a real 404). Those two addresses are also reachable directly and answer 404. A product hidden between the proxy and the page still falls back to "Product not found" with status 200. The "Product not found" page follows 11 §5.11 (black button to the home page) with the heading FR-CAT-011 names. Left out: the full-screen photo view (11 §5.5 marks it "Proposed, small"). The sticky bar on a phone also shows while the main button is below the screen, not only after it scrolled away (11 DES-052 says "scrolls out of view"). A colour with a photo-less gallery keeps the colour thumbnail as the plain box. The size row's "Choose a size" line is red (`--color-error`).
