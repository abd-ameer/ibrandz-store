# Status

Keep this under 30 lines. History lives in the PRs, not here.

| | |
|---|---|
| Phase now | P0 done (PR #1). Data model approved 2026-12-08, schema frozen. Next: merge PR #1, then `/plan-phase P1` |
| Spec version | v0.30 |
| Last updated | 2026-12-08 |

## Questions for Abdullah
- P2-06 (#27): when the sheet has Black M and White L but no Black L or White M row, `createProduct()` still makes all four combinations; the two with no row stay switched on at stock 0, and the import report lists them under "No row in the sheet". Should the import switch them off instead?

## Answered
- P2-04 (#25): the last photo of a colour can be removed after publishing (DEC-181). Size charts save width and height, at least 750 px wide (CR-018, DEC-182).
- Data model: approved (2026-12-08).
- Photos: storage adapter as planned; local disk in development; the production choice is made with the host (OQ-043).
- The first migration in M0: OK.
- `scripts/spec.sh 11:11`: fixed, it now matches `##` headings and deeper.
- Exchanges: one item per exchange request. Yes.
- Orders paid fully with credit store `paymentMethod = STORE_CREDIT`. Yes (FR-PAY-002 wording updated).
- P1-04 (#5) review, 2026-12-14 (DEC-168 to DEC-171; not yet in `docs/spec` on `dev`): a password reset ends the other sessions, Disable stops open invite and reset links, and the seed re-invites the Owner only while still Invited with no live link: all confirmed as built. Re-enabling someone who never set a password now sends a new invite in the same action (no Resend needed). A dead invite link shows "A newer invite was sent for this account" when a newer invite exists, otherwise "This invite has expired" (DEC-172; also not yet in `docs/spec` on `dev`). An invite cancelled by Disable, with no newer invite yet, shows the expired message.

## Differences from the spec
- P1-02 (#3): `requireRole()` takes a permission key (`requireRole("credit.void")`), not the spread role list shown in architecture §3, so a DENIED audit row names the action tried. `requireRole()` with no key = any Active staff.
- P2-01 (#22): Delete category asks for confirmation in a dialog (Abdullah, 2026-12-15). 11 has no dialog; it borrows the drawer's look (§6.4).
- P2-06 (#27), choices the spec does not cover: the category, size and colour in the sheet match ignoring capitals and extra spaces, like product names and fits ("t-shirts" finds T-shirts, "xl" is saved as XL, "black" and "Black" are one colour). A row also needs a fit (at most 30 characters) and a colour of at most 40 characters, the same limits as the admin forms. The import writes no `AuditLog` row: it is not an admin action, and every stock change has its `INITIAL_IMPORT` movement with staff System.
- P2-03 (#24), choices the spec does not cover, for Abdullah to check: a colour name has at most 40 characters; adding back a removed size or colour switches all its combinations on again, also ones switched off one by one before; after a move to a category with the other size list, the old variants stay switched off and cannot be switched on.
