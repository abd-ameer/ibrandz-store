# Handover: start here in a new chat

**Written:** 2026-11-24, last updated at spec version **Draft v0.30** (2026-12-05, CR-013 back to one app; M0 built, being restructured, waiting for data model approval)
**Purpose:** let a new chat in this Project continue the I-BRANDZ spec exactly where the previous chat stopped, without relying on chat history.

> **For Claude in the new chat:** read this file first, then `README.md`, `open-questions.md` and `decision-log.md`. Read any module file in full before changing it. The Project docs are the source of truth, not memory or earlier chats. If something here conflicts with a module file, the module file wins and the conflict should be flagged.

## 0. Where the files live (read before touching any file)

| Place | What it is |
|---|---|
| **Claude Project "ibrandz spec dev"** | Source of truth for the spec. Every change is written here first |
| **`/home/abdullah-ameer/Desktop/I-BRANDZ/`** on Abdullah's Ubuntu machine | **The only local folder for this project** (set 2026-11-30). Link this folder to every new session. It holds a copy of the Project docs with the same layout (`product-spec/`, `dev-handover/`, `client-handover/`), plus the folders listed in the next row. The `ibrandz-store` code repo goes inside it too (see `dev-handover/SETUP-CHECKLIST.md`) |
| Also in that folder | `design-reference/` (the 16 reference screenshots only, internal, never in the repo); `brand-assets/` (the client's secondary logo as a **raster PNG**, `logo-secondary.png`, plus two brand reference pages, not for launch); `repo-starter/ibrandz-store/` (old starter files, out of date since 2026-12-02; the real repo `ibrandz-store/` is now the master). Old copies were cleared out on 2026-11-30; there is no archive folder |

Rules:
- Any instruction, older chat or file that points to a different local folder (another path, a Windows folder, Downloads) is out of date. Use the folder above instead.
- When a Project doc changes, write the same file into the local folder in the same round so the two stay identical. If the session has no access to the computer, say which local files are now behind.
- If the local copy and the Project ever differ, the Project wins; flag the difference.

## 1. Where things stand

| File | Status |
|---|---|
| README, decision log (DEC-001 to DEC-161), open questions, change log (CR-001 to CR-013) | Up to date as of v0.30 |
| 00 Product overview | Draft. Small fixes pending (section 3 below) |
| 01 Scope and roles (incl. permission matrix) | Draft. No blocking questions. OQ-052 (Store Manager refunds) may change §4 |
| 02 Product catalog | Draft. Waiting on the client's starting fit list (OQ-021). Several sub-rules still Proposed |
| **03 Inventory** | **New 2026-11-30.** Main rules Approved (DEC-143 to DEC-151). Record shop sale, clash warning, missing items, adjust and receive stock, automatic stock rules, stock history on its own page, one-time Excel import |
| 04 Cart and checkout | Draft. **Build unblocked** with placeholder delivery fees (DEC-152). Real rate card needed before go-live (OQ-002) |
| 05 Payments | Draft. Blocked by OQ-023 for late payments only. Koko (after launch) blocked by OQ-044 to OQ-046. FR-PAY-009 needs the small fixes in section 3 |
| 06 Orders | Draft. CR-009 applied: cancel after Shipped for returned undelivered parcels, re-delivery keeps Shipped. New FR-ORD-010 partial cancellation of missing items (WhatsApp refund choice) |
| 07 Shipping, exchanges, store credit | Draft. Needs the small fixes in section 3 |
| 08 Admin | Draft. Now unblocked (03 written). Needs the new inventory and order screens added (section 3) |
| 09 Non-functional | Tech stack **Approved** (Next.js, PostgreSQL, Prisma). Host open (OQ-043, target 2026-12-03, does not block local development). Performance on hold for Shazan. Security, backups, data retention, browser support not started |
| 10 Marketing and notifications | Approved. Release split by CR-011: sign-ups at launch; alert sending, subscriber screen and analytics about one week after launch (phase P9). OQ-060 (Meta ads in launch week) open |
| **11 Design system** | **Approved 2026-11-30** (DEC-140 to DEC-142, DEC-153 to DEC-155). **Brand colours added (CR-010, DEC-157):** Luxury Black #141414, Champagne accent on black areas only, secondary logo. Open, not blocking: home page wording, photos, logo files (OQ-058), client OK for a redrawn logo (OQ-059) |
| Policy pages | Word drafts finished 2026-11-27, ready to send to the client. See `policy-pages-brief.md` |
| `client-handover/` (outside the spec) | `staff-guide-notes.md` (training notes for Owner and Store Manager) and `send-to-client.md` (what to send and ask the client). Not part of the build |
| `dev-handover/` | `SETUP-CHECKLIST.md`, `CLAUDE-CODE-FIRST-PROMPT.md` (Milestone 0, rewritten 2026-12-02), `spec-audit-prompt.md`. `CLAUDE.md` here is only a pointer now |
| `ibrandz-store/` (repo, master copy; a copy of `CLAUDE.md` and `docs/dev/` is also kept in the Project under the same path) | Coding agent files since 2026-12-02: `CLAUDE.md` (rules for every session), `docs/dev/` (phases, business rules, spec routing, glossary, open items, workflow), `scripts/spec.sh`, issue scripts, `/plan-phase` and `/work-issue` commands, CI |
| **Design System artifact "I-BRANDZ"** (https://claude.ai/artifact/9MQCs72oBJGfvVXzGhQo7h) | Created 2026-11-30 from 11-design-system and the measured reference: tokens, Geist font, brand book, 12 component previews. A visual companion to 11; if they differ, 11 wins. Logo slot empty until OQ-058. **Updated for CR-010 the same day**: Luxury Black, champagne accent token, BrandStrip component |
| Glossary, traceability | Not started |

No approved baseline yet. Abdullah wants to start development as soon as possible, before a formal baseline.

## 2. What to do next

0. **Development workflow (2026-12-02).** Claude Code works from the repo: `ibrandz-store/CLAUDE.md` (master copy), `docs/dev/` and one GitHub issue per task (`docs/dev/workflow.md`). When the spec changes, copy the files into the repo's `docs/spec/`, update any matching line in `docs/dev/business-rules.md`, `spec-routing.md` or `open-and-deferred.md`, and run `scripts/stale-issues.sh <IDs>`. Launch split: CR-011.
1. **Development can start.** Everything needed is Approved (DEC-156), except FR-PAY-007 late payments (OQ-023, open) and the performance targets (Shazan, use as guidance).
2. **Start development** with Claude Code on Ubuntu, repo inside the I-BRANDZ folder: base project, design tokens, catalog pages, cart, checkout. Build order in 11 §11.
3. **Next spec work:** 09 round 2 (security, backups, data retention, browser support), drafted by Claude for Abdullah to approve.
4. **Abdullah:** pick the host by about 2026-12-03 (OQ-043). Send `client-handover/send-to-client.md` items to the client, starting with the Excel format, photo guide, rate card, logo and contact details.
5. **Later:** Shazan's review of the performance targets, 09 round 2 (security, backups, retention, browser support).

## 3. Small fixes to make next time those files are touched

None of these change behaviour beyond what is already approved.

- `00-product-overview.md`: the launch scope summary (§6, §7) is older than 01 §1. Shorten it to a short summary that points to 01. Target customers: the site is intended for adults (DEC-137), so the "aged about 10 to 40" range needs rewording. (Marked do-not-read for developers in CLAUDE.md, so not urgent.)
- **Policy Word drafts:** add the two NEW 2026-11-30 facts from `policy-pages-brief.md` (missing items and partial refunds) and the shared-stock sentence to the Terms before publishing.
- `brand-assets/logo-secondary.png` is a 1536 x 1024 glossy raster (gold and silver effects). It was saved with a `.svg` name by mistake and renamed on 2026-12-01. It is fine as a reference, but the site still needs the flat versions in DES-103 (white, one-colour `#141414`, square mark), ideally as real SVG (OQ-058, OQ-059). The style brief for the client is in `client-handover/send-to-client.md` §2.1.
- `11-design-system.md` §1.2 and §14 still say the screenshots were "sent as `design-reference-screens.zip`". The zip is gone; they are now in `design-reference/`. Editorial fix next time 11 is touched.
- When a spec file changes, copy it into the repo's `ibrandz-store/docs/spec/` (`repo-starter/` is no longer kept up to date).

## 4. Decisions still open

**Abdullah:** OQ-043 (host, by 2026-12-03), OQ-055 (home page wording), OQ-023 (kept open), OQ-038, OQ-040, OQ-046.

**Waiting for Shazan (on hold):** DEC-119 performance targets, OQ-023 late payment.

**For the client (via Abdullah):** OQ-002 rate card, OQ-058 logo and contact details, OQ-054 photos, OQ-050, OQ-052, OQ-003, 005 (rest), 008, 013 (rest), 016, 021 (fit list), 028 (rest), 029, 034 (Pixel ID), 035, 039, 044, 045, 049. All listed in client-friendly wording in `client-handover/send-to-client.md`.

**Shared with other parties:** OQ-015, 018.

Full wording of every question is in `open-questions.md`.

## 5. How we work (keep doing this)

**People and authority**
- Abdullah Ameer is the main approval authority. Shazan (his partner) can also approve. Client decisions from Mr Rilwan are reported by Abdullah. Claude only recommends.
- Provenance tags in the decision log: `[Client via Abdullah]`, `[Abdullah]`, `[Shazan]`, `[Claude rec.]`.

**Process**
- Discovery in rounds of about 3 to 6 questions, one topic at a time. **Abdullah prefers one question at a time with lettered options and a recommendation** (worked well for inventory on 2026-11-30). Challenge vague answers, flag contradictions, give options with trade-offs.
- Nothing is Approved unless Abdullah or Shazan clearly says so. Silence is not approval. Partial or unclear answers stay open, and Claude asks again.
- Changing something already Approved needs a change request in `change-log.md` (next free ID: **CR-014**), even if it is Abdullah's own idea.
- Next free IDs: **DEC-162**, **OQ-061**, **CR-014**, **NFR-PARK-003**. Requirement IDs per module continue from the last one in that module (for example FR-INV-013, FR-ORD-011, FR-CHK-017, FR-ADM-012, FR-MKT-018, FR-CAT-020, FR-SHP-006, DES-104). Never reuse an ID.
- Anything meant for the client or for training staff goes in `client-handover/`, **not** in the spec files (Abdullah, 2026-11-30).
- Abdullah does not want extra automation unless it is simple and clearly useful. Ask before adding automatic behaviour.
- **Whenever a spec file changes, check the repo's `CLAUDE.md` and `docs/dev/` files** (`business-rules.md`, `spec-routing.md`, `open-and-deferred.md`, `phases.md`) and update them in the same round if a rule, section number or status they mention has changed. Then run `scripts/stale-issues.sh <IDs>` to find open issues to update.
- **Whenever a Project doc changes, copy it into `/home/abdullah-ameer/Desktop/I-BRANDZ/`** at the same relative path (section 0).
- Batch file updates at the end of a round rather than rewriting the same file many times.
- Before writing a Project doc, read its current version so nothing written elsewhere is overwritten. More than one chat may edit the same files on the same day.
- Many answers come by voice and may be cut off mid-sentence or misheard (for example "card" meant "cart", "unticked" came through as "on TikTok"). If a message ends abruptly or a word looks wrong, say how it was read and ask Abdullah to confirm.
- When the chat gets very long, say so and prepare a handover like this one.

**Writing style for the spec**
- Plain, student-like English. **No em dashes.** No AI-sounding phrasing.
- Prose mixed with tables and bullet points, not prose-heavy.
- Every requirement has an ID, a status, a source decision, and testable acceptance criteria where it matters.
- Mark individual sub-rules as *(Proposed)* when only part of a requirement is approved.

## 6. Key facts to keep in mind

- Client: I-BRANDZ, small men's clothing store, No 74 Stace Road, Colombo 14. Owner Mr Rilwan. Sells shirts, T-shirts and pants, LKR 1,000 to 5,000, island-wide in Sri Lanka. The website is intended for adults (DEC-137).
- Starter package. Go-live target around **2026-12-10**. English-only site.
- Tech: Next.js, PostgreSQL, Prisma (DEC-118). Font Geist (DEC-141). Visual reference row.representclo.com, look only (DEC-140). Development on Abdullah's **Ubuntu** machine.
- Shop and website share **one stock count** (DEC-121). Shop sales are recorded on the Record shop sale screen (DEC-143); clashes with online orders are caught there (DEC-144).
- PayHere only at launch, no COD. **PayHere refunds only in full**, so partial refunds go by bank transfer, arranged on WhatsApp (DEC-151). **Koko** is part of Starter and comes straight after launch (CR-005).
- Refunds: store credit codes (3 months, part use, one per order) for change-of-mind returns, exchanges where the size is sold out (delivery fee not included), customer-caused failed deliveries (minus delivery fee and return charge), and customer-requested cancellations (asked again in OQ-050). **Money refunds** for wrong or damaged items (including delivery fee), when the shop cancels for its own reason, for courier or shop undelivered parcels, and for missing items (partial: customer chooses credit or bank transfer). Lost parcels are re-delivered free. Only the Owner records money refunds for now (OQ-052).
- Guest checkout only, no accounts. Exchanges are requested by email, WhatsApp, phone or in the shop, and created by staff (DEC-136).
- PayHere requires Refund, Privacy and Terms pages live before activation (DEC-085).
- Sri Lanka's Personal Data Protection Act core rules (Part I) take effect on **1 January 2027**. This is why marketing consent must be an active choice (DEC-020, CR-002 rejected).
- Newsletter sign-up points: post-payment bottom sheet (FR-CHK-015), email Join line (FR-CHK-016), unticked box on the back-in-stock form (FR-MKT-001), footer sign-up (FR-MKT-007). No confirmation emails for sign-ups.

## 7. Suggested first message for the new chat

> Continue the I-BRANDZ spec. My local folder is /home/abdullah-ameer/Desktop/I-BRANDZ. Read product-spec/HANDOVER.md first, then README, open-questions and decision-log. Then let's [go through the design list in 11 §13 / update 08-admin for the new inventory screens / start 09 round 2].
