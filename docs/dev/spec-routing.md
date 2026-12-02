# Spec routing table (Layer 2)

Used by `/plan-phase` to put the right spec pointers into each issue, and by an agent only when an issue names no spec references. Read with `scripts/spec.sh`: an ID like `FR-PAY-004`, a design rule like `DES-022`, or a section like `11:5.6` (module 11, section 5.6).

| Task | Must read | If needed |
|---|---|---|
| Project setup, database, environment, scheduled jobs | `09:3` | FR-PAY-006, FR-PAY-010 |
| Design tokens, fonts, global layout, header, footer, phone menu | `11:2`, `11:3`, `11:5.1`, `11:5.7`, `11:5.8`, `11:6`, `11:11` | `11:9` accessibility, `11:10` performance |
| Home page (including brand strip DES-022) | `11:5.2`, `11:3.1.1` | FR-CAT-015 (Newest sort) |
| Category page, filters, sorting, product cards | FR-CAT-013 to FR-CAT-019; `11:5.3`, `11:5.4` | FR-CAT-004 (swatches, DEC-155) |
| Product page, variant picking, size guide, sold out | FR-CAT-004 to FR-CAT-011; `11:5.5`, `11:6.5`, `11:6.6`, `11:6.9` | FR-MKT-001 (Notify me form) |
| Notify me form and saved alerts (launch) | FR-MKT-001, FR-MKT-017 | `11:6.9` |
| Footer newsletter sign-up (launch) | FR-MKT-006, FR-MKT-007 | `11:5.7` |
| Cart (drawer on laptop, page on phone) | `04:2`; `11:5.6` | FR-INV-001 |
| Checkout page, fields, delivery fee, credit code field | `04:3`; `11:5.9` | FR-SHP-001, FR-CRD-003 |
| PayHere payment flow, holds, results | FR-PAY-001 to FR-PAY-006, FR-PAY-008, FR-PAY-010 | FR-CRD-005 |
| Confirmation page, newsletter bottom sheet, Join line | `04:4` | FR-MKT-006 |
| Orders: data, statuses, shipping, tracking, emails | FR-ORD-001 to FR-ORD-005, FR-ORD-008 | `08:4` order actions |
| Track my order, Request cancellation | FR-ORD-006, FR-ORD-009 | FR-CHK-015 (shared secure token) |
| Staff cancellations, refund reasons, Refund due | FR-ORD-007, FR-PAY-009 | FR-INV-008, FR-CRD-001, FR-CRD-006 |
| Missing items, partial cancellation, WhatsApp refund choice | FR-ORD-010, FR-INV-004, FR-INV-005 | FR-PAY-009 |
| Returned undelivered parcels, re-delivery | FR-ORD-003, FR-ORD-004, FR-ORD-007 | FR-SHP-005, FR-INV-009 |
| Stock: shop sale, receive, adjust, history, low stock | FR-INV-001 to FR-INV-012 (only the ones in scope) | FR-ADM-005, `08:4` |
| First product import from Excel | FR-INV-011 | FR-CAT-012, FR-CAT-019 |
| Exchanges and returns | `07` Part B (FR-RET-*) | FR-INV-009, FR-INV-010 |
| Store credit codes | `07` Part C (FR-CRD-*) | FR-CHK-009, FR-PAY-003 |
| Admin login, staff accounts, invites | `08:1` | `01:4` |
| Admin home pages, work page, Owner sales page | `08:2`, `08:3` | FR-ORD-010 (3-day tag), FR-MKT-005 |
| Admin screens in general, permissions | `08:4`; `01:4`, `01:5` | the module named in the screen's row |
| Products, categories, fits, size charts in the admin | FR-CAT-002, FR-CAT-004, FR-CAT-008 to FR-CAT-012 | `08:4` |
| Delivery fee settings | FR-CHK-008 | `01:4` (Owner only) |
| Policy pages (Refund, Privacy, Terms) | `policy-pages-brief.md` (placeholder text until the client's drafts) | FR-CHK-011; `11:5.11` |
| Page speed, images | `09:2` (guidance) | `11:10` |
| **P9** Back-in-stock sending | FR-MKT-002 to FR-MKT-004, DEC-159 | FR-INV-002 (stock increases), FR-MKT-003 |
| **P9** Subscriber screen, mark unsubscribed, export | FR-MKT-008, FR-MKT-009 | `08:4` Subscribers |
| **P9** Cookie bar, GA4, Meta Pixel, events | FR-MKT-012 to FR-MKT-015 | `11:6.10` |
| "Why was this decided?" | `scripts/spec.sh DEC-123` | `scripts/spec.sh CR-011` |
| "Is X still open?" | `scripts/spec.sh OQ-023` | |
