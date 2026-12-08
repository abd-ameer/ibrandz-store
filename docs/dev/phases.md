# Build phases

Each phase becomes a set of GitHub issues (`/plan-phase P<n>`, then `scripts/seed-issues.sh P<n>`). Seed a phase only when the one before it is nearly done, so issues never go stale.

| Phase | Contents | Depends on | Release |
|---|---|---|---|
| P0 | Milestone 0: setup, design tokens, technical design, data model (including P9 fields), codebase map. **Built 2026-12-02 (PR #1); restructured to one app before merge (CR-013)** | | Launch |
| P1 | Core services: staff login and invites (08 §1), `requireRole()`, `audit()`, stock service and movements, holds, money helpers, email adapter, storage adapter, cron route guard, seed script | P0 approved | Launch |
| P2 | Catalog admin: categories, fits, size charts, products, variants, photos, draft and publish (02, 08 §4). Excel import script (FR-INV-011) | P1 | Launch |
| P3a | Storefront: header, footer with footer sign-up (FR-MKT-007), home, category page, product page with the Notify me form (FR-MKT-001) | P2 | Launch |
| P3b | Stock screens: record shop sale, receive stock, adjust, history, low stock (03, 08). Can run in parallel with P3a | P1, P2 | Launch |
| P4 | Cart (drawer on laptop, page on phone), checkout, delivery fee settings (04, FR-CHK-008) | P3a | Launch |
| P5 | PayHere, holds, orders, confirmation page with the newsletter sheet, order emails with the Join line, Track my order (05, 06, 04 §4) | P4 | Launch |
| P6 | Order operations: cancellation requests, staff cancellations by reason, missing items and partial cancellation, returned parcels, exchanges, credit codes (including use at checkout), refund recording (06, 07, 05 FR-PAY-009) | P5 | Launch |
| P7 | Admin home pages: work page (with waiting counts FR-MKT-005) and Owner sales page (08 §2, §3). Policy pages with placeholder text | P5, P6 | Launch |
| P8 | Launch hardening: permission review against 01 §4, speed check (09), launch checklist | All above | Launch |
| P9 | Back-in-stock sending (FR-MKT-002 to FR-MKT-004, first run DEC-159), subscriber screen, marking unsubscribed, export (FR-MKT-008, FR-MKT-009), cookie bar, GA4, Meta Pixel, purchase event (FR-MKT-012 to FR-MKT-015) | P5, P7 | About one week after launch (CR-011) |

Rules for every phase:
- Business logic always goes in `src/core` (the only code that touches the database). Pages, forms and routes stay thin (CR-013).
- The schema is frozen after the M0 data model is approved. Schema changes get their own issue labelled `schema`, and `schema` issues never run in parallel.
- `risk:high` issues (stock, holds, PayHere, credit codes, refunds, permissions) are built on Opus. Others on Sonnet.
- `needs-human` issues have a step only Abdullah can do (PayHere tunnel, sandbox payment, check on a real phone).
