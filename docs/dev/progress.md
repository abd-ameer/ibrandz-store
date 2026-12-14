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
- Data model: approved (2026-12-08).
- Photos: storage adapter as planned; local disk in development; the production choice is made with the host (OQ-043).
- The first migration in M0: OK.
- `scripts/spec.sh 11:11`: fixed, it now matches `##` headings and deeper.
- Exchanges: one item per exchange request. Yes.
- Orders paid fully with credit store `paymentMethod = STORE_CREDIT`. Yes (FR-PAY-002 wording updated).

## Differences from the spec
- P1-02 (#3): `requireRole()` takes a permission key (`requireRole("credit.void")`), not the spread role list shown in architecture §3, so a DENIED audit row names the action tried. `requireRole()` with no key = any Active staff.
- P1-04 (#5), not written in FR-ADM-001 to 004, please confirm: a password reset signs out the person's other sessions; Disable also stops their open invite and reset links, and re-enabling someone disabled before they set a password puts them back to Invited (the Owner then uses Resend invite); a link replaced by Resend invite shows the expired-link message; running the seed again sends the Owner a new invite only while the Owner is still Invited and the last link has run out.
