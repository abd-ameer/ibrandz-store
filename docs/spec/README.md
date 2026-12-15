# I-BRANDZ E-Commerce: Product Requirements Specification

| | |
|---|---|
| **Spec version** | Draft v0.40 (ready for development) |
| **Latest approved baseline** | None yet |
| **Last updated** | 2026-12-15 |
| **Project owner / main approval authority** | Abdullah Ameer |
| **Also approves** | Shazan (Abdullah's partner) |
| **Client** | I-BRANDZ (owner: Mr Rilwan) |
| **Target go-live** | Around 2026-12-10 |
| **Language** | English only (site, admin, emails) |
| **Local folder** | `/home/abdullah-ameer/Desktop/I-BRANDZ/` (Abdullah's Ubuntu machine). The only local folder for this project; link it to every new session |

> **Starting a new chat on this spec?** Read [HANDOVER.md](HANDOVER.md) first. It says where things stand, what to do next, and how we work.

> **Where the files live.** The Claude Project "ibrandz spec dev" is the source of truth. A copy with the same layout (`product-spec/`, `dev-handover/`, `client-handover/`) is kept in `/home/abdullah-ameer/Desktop/I-BRANDZ/`, and every change is copied there in the same round. Any instruction pointing to another local folder is out of date. Details in HANDOVER §0.

## What this is

This folder is the single source of truth for how the I-BRANDZ online store should behave. Human developers and coding agents (for example Codex) build and test from it. It is split into modules so each feature area can be read, reviewed and changed on its own, and so it can live in Git.

## Rules for developers and coding agents

> **Coding agents start with the repo's own `CLAUDE.md`** (`ibrandz-store/CLAUDE.md`, the master copy since 2026-12-02). It holds the rules every task needs. Feature rules, the routing table, the glossary and open items are in the repo's `docs/dev/`. Agents read single requirements with `scripts/spec.sh`, never whole spec files.

- Only build requirements marked **Approved** or **Implementation Ready** in a module file. **Proposed**, **Deferred** and **Superseded** items must not be built.
- Reference requirement IDs (for example `FR-CAT-001`) in commits, PRs and test names.
- If something is listed in `open-questions.md`, do not invent the behaviour. Stop and flag it.
- If you find a contradiction or a missing rule while building, report it. Do not decide it silently.
- Technical choices are yours only where a module says so explicitly.
- Who can do what is defined **only** in the permission matrix in `01-scope-and-roles.md` §4.
- Only features named in `01-scope-and-roles.md` §1 are in scope.
- A change request marked Under Review in `change-log.md` is **not** applied. Build to the current approved rule.
- The `client-handover/` folder (staff guide notes, things to send the client) is **not** part of the build. Ignore it.
- **DEC-156 (2026-11-30):** all remaining Proposed rules were approved. Every module now shows the approved status inline. Not approved: FR-PAY-007 (OQ-023, open) and the 09 page speed and cart targets NFR-PERF-001 and NFR-PERF-002 (awaiting Shazan, use as guidance). The photo target NFR-PERF-003 **is** approved (DEC-163, 2026-12-08).
- Product photos are stored on **Cloudinary** (DEC-162, 09 NFR-STOR-001).
- How the customer site **looks** is defined in `11-design-system.md`. It never adds features. The visual reference site is for look and layout only (DEC-140).

## Module index

| File | Purpose | Status | Depends on |
|---|---|---|---|
| [HANDOVER.md](HANDOVER.md) | Where the spec stands, next steps, working rules, where the files live, for continuing in a new chat | Current as of v0.30 | All |
| [00-product-overview.md](00-product-overview.md) | Business context, goals, market, launch scope summary | Draft | None |
| [01-scope-and-roles.md](01-scope-and-roles.md) | Authoritative launch scope, actors, roles, permission matrix | **Approved**. Scope and permission matrix updated for the 2026-11-30 features | 00 |
| [02-product-catalog.md](02-product-catalog.md) | Categories, products, variants (size x colour), size lists, photos, size charts, editable fits, filters, sorting | **Approved**. Starting fit list from the client (OQ-021), Slim and Regular until then | 00 |
| [03-inventory.md](03-inventory.md) | Shared stock, stock movements with reasons, Record shop sale, clash with online orders, missing items, adjust and receive stock, automatic stock rules, returns, Excel import | Draft. Main rules **Approved** 2026-11-30 (DEC-143 to DEC-151). Some sub-rules Proposed | 02, 05, 06, 07 |
| [04-cart-checkout.md](04-cart-checkout.md) | Guest cart, cart re-checks, one-page checkout, fields, terms line, post-payment newsletter sheet and email Join line | Draft, Under Review. **Build unblocked** with placeholder delivery fees (DEC-152). Real rate card needed before go-live (OQ-002) | 02, 03, 05, 07 |
| [05-payments.md](05-payments.md) | PayHere flow, payment results, 10-minute stock reservation, refunds, Koko after launch | **Approved** except FR-PAY-007 (OQ-023, kept open). Koko release blocked by OQ-044 to OQ-046 | 04, 06, 07 |
| [06-orders.md](06-orders.md) | Order data, statuses, cancellation requests, staff cancellations by reason, customer emails, Track my order | **Approved** (incl. Track my order, partial cancellation FR-ORD-010, CR-009) | 01, 04, 05, 07 |
| [07-shipping-returns.md](07-shipping-returns.md) | Delivery address and fees, manual courier, exchanges by email, WhatsApp or phone (7 days), store credit codes (3 months) | **Approved**. Placeholder delivery fees (DEC-152); client answers OQ-005, OQ-028, OQ-029, OQ-050 open | 01, 05, 06 |
| [08-admin.md](08-admin.md) | Admin login, staff accounts, home pages, settings, alerts, admin screens | **Approved**, inventory and order screens added. OQ-052 open (Owner-only refunds until answered) | 01, 02, 03, 05, 06, 07 |
| [09-non-functional.md](09-non-functional.md) | Performance targets, tech stack, photo storage and hosting. Still to do: security, backups, privacy and data retention, browser and device support | Draft. **Tech stack Approved 2026-11-30** (Next.js, PostgreSQL, Prisma); one app (CR-013). **Photos on Cloudinary and NFR-PERF-003 Approved 2026-12-08** (DEC-162, DEC-163). NFR-PERF-001 and 002 awaiting Shazan. Host and email service open (OQ-043), do not block local development | 01, 02, 04 |
| [10-marketing-notifications.md](10-marketing-notifications.md) | Back-in-stock alerts, email newsletter list, cookie banner, GA4, Meta Pixel, UTM (done). Post-launch sender and SMS discounts (recorded). Under-18 handling parked (DEC-117). Discovery complete | **Approved**. Split release (CR-011): sign-ups at launch; sending, subscriber screen and analytics about one week after. Pixel ID (OQ-034) needed for that release | 02, 03, 04, 05, 06 |
| [11-design-system.md](11-design-system.md) | Customer site look and layout: tokens (colour, type, spacing, motion), page layouts for phone and laptop, components, photo guide, fonts. Built from a measured analysis of the visual reference (row.representclo.com), visual only (DEC-140) | **Approved** 2026-11-30 (DEC-140 to DEC-142, DEC-153 to DEC-155). Brand colours added by CR-010 (DEC-157). Open, not blocking the build: OQ-054, OQ-055 wording, OQ-058, OQ-059 | 01, 02, 04, 09, 10 |
| [policy-pages-brief.md](policy-pages-brief.md) | Facts the Refund Policy, Privacy Policy and Terms pages must state. Word drafts produced 2026-11-27 | Updated 2026-11-30. Two new Refund Policy facts to add to the Word drafts before publishing | 04 to 07, 10 |
| [decision-log.md](decision-log.md) | Every decision with status and who approved it, grouped by topic | Up to date (DEC-001 to DEC-196) | None |
| [decision-notes.md](decision-notes.md) | Background: options weighed and reasons behind the bigger decisions. Not needed for development | Moved out of the decision log in v0.35a | decision-log |
| [open-questions.md](open-questions.md) | Unanswered questions, priority, who must answer, parked items | Up to date as of v0.32 | None |
| [change-log.md](change-log.md) | Changes to approved requirements (change requests) | CR-001 applied, CR-002 rejected, CR-003 to CR-020 applied (CR-012 reversed by CR-013, CR-014 reversed by CR-015) | None |
| glossary.md | Shared terms (variant, store credit code, etc.) | Not started | None |
| traceability.md | Goals to requirements to tests | Not started | All |

Files without links have not been written yet. They get created as each discovery topic is finished.

## Requirement statuses

| Status | Meaning |
|---|---|
| Proposed | Suggested, not approved |
| Under Review | Being checked for gaps, conflicts and edge cases |
| Approved | Accepted by the approval authority |
| Implementation Ready | Approved, fully specified, no blocking dependencies |
| Deferred | Postponed on purpose |
| Rejected | Considered and excluded |
| Superseded | Replaced by another approved item |

Approved does not mean Implementation Ready. Nothing is approved because nobody objected.

## Approval authority and provenance

- **Abdullah** is the main approval authority. All client decisions from Mr Rilwan are relayed through Abdullah, and contradictions are resolved through him.
- **Shazan**, Abdullah's partner, can also approve decisions (DEC-073).
- **Claude** can recommend and draft only, never approve.

Every decision records where it came from:

| Tag | Meaning |
|---|---|
| `[Client via Abdullah]` | Client decision, reported by Abdullah |
| `[Abdullah]` | Decided by Abdullah under his own authority |
| `[Shazan]` | Decided by Shazan (none yet). Items waiting for him are listed in open-questions under "Waiting for Shazan's review" |
| `[Claude rec.]` | Claude recommendation, not approved unless the status says so |

## Baselines

No approved baseline yet. Target: **Baseline v1.0** once modules 01 to 08 have no blocking open questions, before the main build starts. Until then, changes to anything already Approved go through [change-log.md](change-log.md).

## Version history

| Version | Date | Change |
|---|---|---|
| v0.1 | 2026-11-24 | README, overview, decision log, open questions |
| v0.2 | 2026-11-24 | Added 02-product-catalog. DEC-033 to DEC-042, OQ-019 to OQ-022 |
| v0.3 | 2026-11-24 | Added 05-payments, 06-orders, 07-shipping-returns. DEC-043 to DEC-050, OQ-023 to OQ-030 |
| v0.4 | 2026-11-24 | Added 01-scope-and-roles (with permission matrix) and 08-admin. DEC-051 to DEC-070, OQ-031 to OQ-033. OQ-010 and OQ-025 answered. FR-PAY-004 approved. Refund rules in 05, 06, 07 updated to store credit (DEC-052) |
| v0.5 | 2026-11-24 | CR-001: "waiting too long" highlight deferred. Added change-log. 10-minute hold approved (FR-PAY-006). "Other e-commerce services" dropped. Partner Shazan can approve. DEC-071 to DEC-073. OQ-009, OQ-017, OQ-027, OQ-033 answered |
| v0.6 | 2026-11-24 | Exchange record approved (FR-RET-001). Exchanges are phone-in only with admin accuracy rules (FR-RET-003, DEC-074). English-only site (DEC-075). Meta Pixel at launch (DEC-076). New OQ-034 (Pixel ID). OQ-011, OQ-026, OQ-030 answered. OQ-023 now for Abdullah and Shazan |
| v0.7 | 2026-11-24 | Added 04-cart-checkout. DEC-077 to DEC-087. District dropdown approved (FR-SHP-001). Policy pages required before PayHere application (DEC-085). CR-002 (pre-ticked newsletter box) opened. New OQ-035 (minimum order), OQ-036 (who writes policy pages). NFR-PARK-001 parked for 09 |
| v0.8 | 2026-11-24 | CR-002 rejected. Newsletter bottom sheet after payment (FR-CHK-015, DEC-088) and email Join line rules (FR-CHK-016, DEC-089) approved. CR-003 opened to remove the checkout checkbox. 06-orders updated for the newsletter answer and Join line |
| v0.9 | 2026-11-24 | CR-003 approved and applied: no newsletter checkbox at checkout (DEC-090, FR-CHK-010 Superseded). Bottom sheet animation details added as Proposed (FR-CHK-015) |
| v0.10 | 2026-11-24 | All checkout detail proposals decided: approved (DEC-093), credit code field always visible (DEC-094), remembering details deferred (DEC-095). Delivery fee settings Owner only (DEC-091). Footer newsletter sign-up approved (DEC-092). Added HANDOVER.md for continuing in a new chat |
| v0.11 | 2026-11-24 | Added 10-marketing-notifications with back-in-stock alerts (FR-MKT-001 to FR-MKT-005). DEC-096 to DEC-100 approved. New OQ-037 (alerts after a product returns from Draft) and NFR-PARK-002 (alert data retention) |
| v0.12 | 2026-11-24 | 10: newsletter list (FR-MKT-006 to FR-MKT-009), post-launch sender and SMS discount promotions recorded (FR-MKT-010, FR-MKT-011), email volume check. CR-004: alerts grouped per email within 45 minutes. DEC-101 to DEC-109. OQ-037 answered. New OQ-038 to OQ-040. 01 permission matrix: subscriber list and export Owner only |
| v0.13 | 2026-11-24 | 10: back-in-stock detail rules approved (DEC-110). Alert data fields kept open (OQ-041) |
| v0.14 | 2026-11-24 | 10: cookie banner, consent loading, tracked events, purchase counted once, UTM (FR-MKT-012 to FR-MKT-016). DEC-111 to DEC-116. DEC-030 approved as a handover item. New OQ-042 (purchases not reported when the customer never returns) |
| v0.15 | 2026-11-24 | Under-18 handling parked, nothing built at launch (DEC-117, OQ-018 Deferred). Module 10 discovery complete |
| v0.16 | 2026-11-24 | Added 09-non-functional: performance targets (NFR-PERF-001 to 003), tech stack Next.js and MongoDB (NFR-TECH-001), hosting (NFR-HOST-001). All awaiting Shazan's review (DEC-118, DEC-119). New OQ-043 (host). Added a "Waiting for Shazan's review" list to open-questions |
| v0.17 | 2026-11-26 | CR-005: Koko is part of Starter, added straight after launch (DEC-120, FR-PAY-011). New OQ-044 to OQ-046 |
| v0.18 | 2026-11-27 | Client meeting answers recorded (DEC-121 to DEC-132): shared stock, 7-day exchanges, money refunds for shop faults, 3-month credit codes, request-only cancellation, Store Manager rights, size lists, image size charts, policy templates, Excel product import, domain and hosting by us, automatic SKUs. CR-006: staff can add fits (DEC-133). Pants 28 to 38 (DEC-134). New OQ-048, OQ-049. 03-inventory unblocked |
| v0.19 | 2026-11-27 | Policy template session. Word drafts of the three policies produced. CR-007: money refund when the shop cancels, store credit when the customer asks (DEC-135, FR-ORD-007 by reason, FR-PAY-009, FR-CRD-001). CR-008: exchange requests by email, WhatsApp or phone (DEC-136, FR-RET-003). Site intended for adults (DEC-137). Customer-caused failed deliveries (DEC-138). New OQ-050 (customer cancellation refund, asked again in the policy draft), OQ-051 (lost parcels). DEC-118 leaning changed to PostgreSQL in a separate session |
| v0.20 | 2026-11-30 | Added 11-design-system from a measured visual analysis of row.representclo.com (laptop 1440 and phone 375). DEC-140 approved: the reference is visual direction only, no features taken from it. DES-001 to DES-100 Proposed. New OQ-053 to OQ-058. Same day: OQ-053 answered, font is Geist (DEC-141); OQ-057 answered, cart is a drawer on laptop and a separate page on phone and tablet (DEC-142). DEC-118 tech stack approved by Abdullah (Next.js, PostgreSQL, Prisma). Next free IDs: DEC-143, OQ-059, CR-009 |
| v0.21 | 2026-11-30 | Added 03-inventory (DEC-143 to DEC-150): Record shop sale, clash warning, missing items cancelled as Out of stock, adjust and receive stock with reasons, automatic stock rules, "Yes, sellable / No, damaged", exchange swaps take stock, one-time Excel import (button only on request), sheet columns approved. CR-009: Shipped orders can be cancelled as Returned undelivered, re-delivery keeps Shipped, stock by reason (06 updated). OQ-048 answered. Added `client-handover/` (outside the build). Next free IDs: DEC-151, OQ-059, CR-010 |
| v0.22 | 2026-11-30 | Partial cancellation for missing items (DEC-151, new FR-ORD-010): rest of the order ships, no delivery fee refund, money first, cash part settled on WhatsApp (store credit or bank transfer) because PayHere only refunds in full. Inventory sub-rules approved (undo 10 minutes, hold clash, shop sales stock-only, manual Item missing flag); return charge field and re-delivery Shipped email approved. Next free IDs: DEC-152, OQ-059, CR-010 |
| v0.23 | 2026-11-30 | Housekeeping. Decision log, open-questions and HANDOVER brought up to date (DEC-140 to DEC-152). Placeholder delivery fees for the build (DEC-152, 04 FR-CHK-008): Colombo LKR 350, Gampaha and Kalutara LKR 400, rest LKR 450; OQ-002 now a go-live item. 3-day "No reply" tag kept on partial cancellations. Next free IDs: DEC-153, OQ-059, CR-010 |
| v0.24 | 2026-11-30 | Design set approved (DEC-153). Home page text set by developer (DEC-154). Optional colour dots on cards, FR-CAT-004 swatch row approved (DEC-155). OQ-056 answered. Next free IDs: DEC-156, OQ-059, CR-010 |
| v0.25 | 2026-11-30 | DEC-156: all remaining Proposed rules approved (01, 02, 05, 06, 07, 08, 10), Track my order approved (DEC-014, OQ-012), alert data fields approved (OQ-041), GA4 and Meta gap accepted for launch (OQ-042), full-credit orders skip PayHere. OQ-023 kept open. Clean-up: 05 refunds table (bank transfer for partial refunds), 07 FR-RET-005 superseded by 03, FR-SHP-002 and FR-SHP-005 updated, 08 new screens (shop sale, receive stock, stock history, Item missing, refund choice, Subscribers). Next free IDs: DEC-157, OQ-059, CR-010 |
| v0.25a | 2026-11-30 | Added `dev-handover/CLAUDE.md`: entry file for Claude Code with business summary, cross-cutting rules, glossary and a task-to-file routing table. Must be updated whenever the spec changes |
| v0.26 | 2026-11-30 | 01, 02 and 10 tidied: inline Proposed markers resolved (DEC-156). 01 scope and permission matrix updated for shop sales, stock screens, partial cancellation, Track my order. 10: alert data is now FR-MKT-017; email volume table updated; client guidance moved to client-handover. Policy brief updated (missing items, partial refunds by bank transfer, WhatsApp, shared stock sentence for the Terms). Repo starter prepared |
| v0.26a | 2026-11-30 | Housekeeping, no requirement changes. Local folder set to `/home/abdullah-ameer/Desktop/I-BRANDZ/` and synced with the Project (old v0.18 local copy moved to `_archive/`). HANDOVER §0 added. Dev setup checklist and first Claude Code prompt rewritten for Ubuntu; CLAUDE.md notes the local master copy and the Ubuntu dev machine |
| v0.27 | 2026-11-30 | CR-010, DEC-157: I-BRANDZ brand colours in 11-design-system. All black is Luxury Black #141414; Champagne #B49C7C is the only accent, on black areas only (DES-101, DES-102); home brand strip (DES-022); secondary logo and its versions (DES-103). Ivory, bronze and logo golds not used in the UI. New OQ-059 (client OK for a redrawn logo). `dev-handover/CLAUDE.md` updated. Next free IDs: DEC-158, OQ-060, CR-011 |
| v0.28 | 2026-12-02 | CR-011, DEC-158, DEC-159: marketing release split. Sign-ups (Notify me form, footer, bottom sheet, Join line) and waiting counts at launch; alert sending, subscriber screen and export, cookie bar, GA4 and Pixel in phase P9, about one week after launch. First-run rule for alerts. New OQ-060 (Meta ads in launch week). Dev workflow moved into the repo: slim `CLAUDE.md`, `docs/dev/` (phases, routing, rules, glossary, open items), GitHub issues per phase, `scripts/spec.sh`. `dev-handover/CLAUDE.md` is now a pointer. Next free IDs: DEC-160, OQ-061, CR-012 |
| v0.29 | 2026-12-02 | CR-012, DEC-160: customer site and admin are two separate apps in one repository, sharing one business-logic package and one database; the admin gets its own subdomain (FR-ADM-001). Host needs added to NFR-HOST-001 and OQ-043 (two apps, admin subdomain, shared photo storage). FR-PAY-002 wording clarified: `store_credit` for orders paid fully with credit (DEC-156 d, no behaviour change). Milestone 0 built (PR #1). Next free IDs: DEC-161, OQ-061, CR-013 |
| v0.30 | 2026-12-05 | CR-013, DEC-161: back to **one app** for the customer site and admin (admin at `/admin`, FR-ADM-001), reversing CR-012 before PR #1 was merged. DEC-160 Superseded. Host needs in NFR-HOST-001 and OQ-043 simplified (one Node.js app; photos need a lasting disk or object storage). Next free IDs: DEC-162, OQ-061, CR-014 |
| v0.31 | 2026-12-08 | DEC-162: product photos on **Cloudinary** (new 09 NFR-STOR-001); photo storage part of OQ-043 answered, host and email service still open. DEC-163: NFR-PERF-003 photos **Approved** by Abdullah (Cloudinary copies per display width, listing under 150 KB, lazy loading, reserved space); NFR-PERF-001 and 002 still with Shazan. Repo `docs/dev/open-and-deferred.md` updated to match. No approved requirement changed, so no CR. Next free IDs: DEC-164, OQ-061, CR-014 |
| v0.32 | 2026-12-14 | P1-01 build review (PR #11): FR-ADM-001 lockout briefly changed to 5 minutes (CR-014, DEC-164) and reverted to 15 the same day (CR-015, DEC-167); merged code uses 15. Session also ends when the browser closes (DEC-165); short passwords get the generic login error (DEC-166). New OQ-061 (order-confirmation email lost if the process crashes between commit and send; decide before P5). Next free IDs: DEC-168, OQ-062, CR-016 |
| v0.33 | 2026-12-14 | P1-04 build review (staff account lifecycle: invites, password reset, disable/re-enable, seed): password reset ends other sessions (DEC-168); Disable cancels any open invite/reset link (DEC-169); Re-enable auto-resends an invite when the account never activated (DEC-170, confirmed matching the build); seed re-invite rule confirmed (DEC-171); a dead invite/reset link now distinguishes "expired" from "replaced by a newer invite" (DEC-172). 42 unit/integration tests, 14 end-to-end passed (2 skipped by design). Next free IDs: DEC-173, OQ-062, CR-016 |
| v0.34 | 2026-12-15 | P2 planning review. Category code pre-filled from the name, editable until saved, launch codes SHR, TSH, PNT (DEC-173). Colour code made from the first 3 letters of the colour name, unique per product, example now TSH-0042-BLA-M (DEC-174). Excel import row checks approved (DEC-175), unknown fits are created (DEC-176), one bad row refuses its whole product (DEC-177). CR-016: products are never deleted, only hidden by moving them to Draft (DEC-178), with a confirm step on Hide (DEC-179). DEC-132 status label corrected. Next free IDs: DEC-180, OQ-062, CR-017 |
| v0.35 | 2026-12-15 | p2-03 build review. CR-017, DEC-180: SKUs follow colour renames until the product is first published, then they are fixed (FR-CAT-012, changes DEC-174's lock point). Next free IDs: DEC-181, OQ-062, CR-018 |
| v0.35a | 2026-12-15 | Housekeeping, no requirement changes. Decision log regrouped by topic; superseded decisions shortened to one line (IDs kept); background notes moved to new `decision-notes.md`. Duplicate decision table removed from 03-inventory §6. Out-of-date statuses corrected: DEC-004 (go-live slipped), DEC-054 (delete removed by DEC-178), DEC-127 and DEC-134 (pants sizes settled). Next free IDs unchanged |
| v0.36 | 2026-12-15 | p2-04 build review. DEC-181: the last photo of a colour can be removed after publishing; the site shows a plain grey box for that colour, the listing card uses the first colour with a photo, the admin shows "No photos" (FR-CAT-008). CR-018, DEC-182: size charts save width and height and must be at least 750 px wide, max 5 MB; client guidance 1080 x 1350 (FR-CAT-009). Next free IDs: DEC-183, OQ-062, CR-019 |
| v0.37 | 2026-12-15 | p2-06 build review. DEC-183: a colour and size with no row in the import sheet is switched off and listed in the report; sold-out sizes need a row with quantity 0 (FR-INV-011, client sheet instructions). DEC-184: import matching ignores capitals, fit 30 and colour 40 character limits, no audit log entry. No approved rule changed, so no CR. Next free IDs: DEC-185, OQ-062, CR-019 |
| v0.38 | 2026-12-15 | P3a and P3b planning review. DEC-185: which orders count for Best selling (FR-CAT-015). DEC-186: sign-up limit by hashed IP, skipped with a warning when no IP, records older than 24 hours deleted (FR-MKT-001, FR-MKT-007). CR-019, DEC-187: shop sale clash only with Paid orders and live holds, newest loses the piece (FR-INV-004). DEC-188: Undo works on any sale within its 10 minutes and clears an open Item missing flag (FR-INV-003). DEC-189: staff stock search includes Drafts. Next free IDs: DEC-190, OQ-062, CR-020 |
| v0.39 | 2026-12-15 | p3a-04 build review (Filter and Sort drawer, issue #43, PR #60). DEC-191: price-sort ties fall back to Newest. DEC-192: a switched-off variant never counts for "In stock only". DEC-193: "Clear all" applies immediately. DEC-194: filter count badge counts groups, not values, and excludes sort. DEC-195: "Clear filters" on the empty state keeps the chosen sort. No approved rule reversed, so no CR. Next free IDs: DEC-196, OQ-062, CR-020 |
| v0.39b | 2026-12-16 | P3B-07 build review, recorded in a separate chat that also called it v0.39. OQ-062 answered: CR-020, DEC-190, a PayHere hold's units marked "Already sold in shop" are never released back to stock (FR-PAY-006, 2 new acceptance criteria; cross-reference in FR-INV-004) |
| v0.40 | 2026-12-16 | P3 close-out. Brings the Project, the local folder and the repo back in step: v0.39 (DEC-191 to DEC-195) had reached only the repo, v0.39b (DEC-190, CR-020) only the Project. FR-CAT-014 and FR-CAT-015 now cite DEC-192 and DEC-191. DEC-196: low-stock and sold-out-waiting lists show Published products only (FR-INV-012; called "DEC-190" in the p3b-03 build notes, renumbered because DEC-190 was taken). Next free IDs: DEC-197, OQ-063, CR-021 |
