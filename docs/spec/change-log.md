# Change Log

**Last updated:** 2026-12-16 (CR-020)

Changes to requirements that were already **Approved**. Changes made during discovery before anything was written are noted in the decision log instead. Change Request IDs are permanent and never reused.

## Register

| CR | Date | Requirement | Change | Reason | Approved by | Status |
|---|---|---|---|---|---|---|
| CR-001 | 2026-11-24 | FR-ADM-008 "Waiting too long" highlight (DEC-066) | Removed from the launch version. Deferred to a later version, to be built only if the client asks for it | Abdullah wants to keep the first version lean for the deadline | [Abdullah] | Approved, applied |
| CR-002 | 2026-11-24 | DEC-020 marketing opt-in is unticked, FR-CHK-010 default state | Make the newsletter checkbox at checkout pre-ticked | Abdullah wanted the least possible effort at checkout and more sign-ups | [Abdullah] withdrew it | **Rejected.** Unticked stays. Replaced by a different approach (DEC-088, DEC-089, CR-003) |
| CR-003 | 2026-11-24 | DEC-087 / FR-CHK-010 newsletter checkbox under the email field at checkout | Remove the checkbox from checkout. Newsletter sign-up happens only through the post-payment bottom sheet (FR-CHK-015) and the email Join line (FR-CHK-016) | Lighter checkout, which is Abdullah's main goal for checkout. The new sign-up points already cover the same need | [Abdullah] | Approved, applied |
| CR-004 | 2026-11-24 | DEC-097 / FR-MKT-002 back-in-stock alerts sent to everyone "at once" | Alerts for the same email are grouped: wait 45 minutes flat after the first becomes due, then send one email listing all of them | Stops a customer waiting on several variants getting several emails within minutes while staff restock one by one | [Abdullah] | Approved, applied |
| CR-005 | 2026-11-26 | 01 §1 Not in launch ("Courier API integration, Koko, Mintpay: higher package") and 00 §7 | Koko moves into the Starter package, added in a release straight after launch as soon as possible. Mintpay and courier API stay in a higher package | Abdullah confirmed Koko is a Starter feature. The earlier record was wrong | [Abdullah] | Approved, applied |
| CR-006 | 2026-11-27 | FR-CAT-010 "The list of values is fixed and managed by developers at launch" | Staff can add new fit values in the admin. The client sends the starting list | Abdullah wants the shop to add fits as it needs them | [Abdullah] | Approved, applied |
| CR-007 | 2026-11-27 | FR-ORD-007 staff cancellation "effects are the same as FR-ORD-006" (store credit), DEC-052, FR-PAY-009, FR-CRD-001 | When the shop cancels a paid order for its own reason, the customer gets a **money refund**. Customer-requested cancellations stay store credit | The shop is liable when it cannot supply (out of stock, price error, delay). Came up while filling the policy templates, which promise a money refund in these cases | [Abdullah] | Approved, applied |
| CR-008 | 2026-11-27 | DEC-074 / FR-RET-003 "Customers call or visit the shop" | Customers ask for exchanges and returns by **email or WhatsApp**, and by phone as well. Shop visit Proposed to keep, to confirm | Abdullah: most people prefer messaging to calling now | [Abdullah] | Approved, applied (shop visit Proposed) |
| CR-009 | 2026-11-30 | FR-ORD-003 "Once Shipped, an order cannot be cancelled"; FR-ORD-006 and FR-ORD-007 "stock goes back automatically" | (a) A Shipped order can be cancelled with a "Returned undelivered" reason; re-delivery keeps the order Shipped with a replaced tracking number. (b) Cancellations with "Out of stock" do not put stock back; returned undelivered items get the "Yes, sellable / No, damaged" question | The spec had no way to record a parcel that comes back undelivered (DEC-138, DEC-139), and putting stock back for a missing item would create stock that does not exist | [Abdullah] | Approved, applied |
| CR-010 | 2026-11-30 | DES-001 "no extra colours" and the colour row of 11 §2 ("No brand colour in the UI"), `--color-black` #000000, `--color-ink` #0D0E0E (DEC-153) | Add the I-BRANDZ brand: Luxury Black #141414 for all black, Champagne #B49C7C as the only accent on black areas, home brand strip, secondary logo | The client supplied its brand colours and logo; Abdullah wants the site to carry the brand | [Abdullah] | Approved, applied |
| CR-011 | 2026-12-02 | 10 FR-MKT-002 to FR-MKT-004, FR-MKT-008 (Owner marking), FR-MKT-009, FR-MKT-012 to FR-MKT-015; 01 §1 launch scope; 08 Subscribers screen | Alert sending, the subscriber screen and export, the cookie bar, GA4 and Meta Pixel move to a release about one week after launch (phase P9). Sign-up points and saved alerts stay at launch. First-run rule for alerts (DEC-159) | Eight days to launch with development not started. Keeps payments and orders from being squeezed. Admin home pages stay at launch because the shop needs them from day one | [Abdullah] | Approved, applied |
| CR-012 | 2026-12-02 | NFR-TECH-001 (one Next.js app for site and admin, as built from DEC-118); FR-ADM-001 "separate admin address (`/admin`)" | Customer site and admin become two separate apps sharing one business-logic package and one database. The admin moves to its own subdomain | Abdullah wants the admin cut off from the public site (own domain, cookies and deploy) | [Abdullah] | Approved, applied, then **reversed by CR-013** before merge |
| CR-013 | 2026-12-05 | CR-012 / DEC-160 (two apps, admin subdomain) | Back to one Next.js app for the site and admin; admin at `/admin` on the same site (DEC-161) | Abdullah: one app is simpler to host, deploy and run for a small shop, and the launch is days away | [Abdullah] | Approved, applied |
| CR-014 | 2026-12-14 | FR-ADM-001 / DEC-069 lockout duration | Lockout duration after 5 wrong passwords changed from 15 minutes to 5 minutes. The 10-character password minimum and the 5-attempt trigger are unchanged | Built as 5 minutes in the P1-01 implementation (PR #11); confirmed as correct during build review rather than reverted to match the spec | [Abdullah] | Approved, applied, then **reversed by CR-015** the same day |
| CR-015 | 2026-12-14 | FR-ADM-001 / DEC-069, DEC-164 lockout duration | Lockout duration reverted to the original **15 minutes**. CR-014 is reversed; DEC-069's 15-minute figure stands | On reflection, the shorter 5-minute window (flagged as a risk in CR-014) was judged not worth keeping: a staff-only login gains little from the faster retry cycle it allows | [Abdullah] | Approved, applied. PR #11 was corrected to 15 minutes before it merged |
| CR-016 | 2026-12-15 | FR-CAT-011, FR-CAT-002, 01 §4 Products row (DEC-054) | Products can no longer be deleted. Staff take a product off the website by hiding it (moving it to Draft), with a confirm step | Deleting would break stock, hold and alert history that points at the variants; hiding already does what staff need | [Abdullah] | Approved, applied to the spec. Build: P2 issue p2-05 |
| CR-017 | 2026-12-15 | FR-CAT-012 "SKUs never change once created", DEC-174 "code fixed once a variant uses it" | SKUs follow colour renames until the product is first published, then they are fixed | A colour name typo would otherwise stay in the SKU forever | [Abdullah] | Approved, applied to the spec. Build: p2-03 (PR open, issue #24) |
| CR-018 | 2026-12-15 | FR-CAT-009 (size chart uploaded as an image, no size rules) | Size charts save width and height, must be at least 750 px wide, max 5 MB | Found in the p2-04 build: without stored dimensions the size guide jumps while loading, and small images are blurry on phones | [Abdullah] | Approved, applied to the spec. Build: p2-04 |
| CR-019 | 2026-12-15 | FR-INV-004 "If they belong to a Paid or Packed order" | A clash only counts Paid (not yet packed) orders and live holds; when several could own the piece, the newest loses it | FR-INV-004 said both "not yet packed" and "Paid or Packed"; a Packed order's piece is already in a parcel. Found in P3b planning | [Abdullah] | Approved, applied to the spec. Build: p3b-07 |
| CR-020 | 2026-12-16 | FR-PAY-006 (hold release), FR-INV-004 ("Already sold in shop" mark) | On release of a PayHere hold (failed/cancelled payment, or 10-minute expiry), any unit of the hold already marked "Already sold in shop" is excluded and never restored to stock; only the remaining unmarked units are released | FR-PAY-006's release rule restored the whole held quantity with no exception for a marked unit. A marked unit already left the shelf through a shop sale (stock already at 0), so restoring it created one phantom unit of stock. Found during the P3B-07 PR review (Claude Code), raised as an open question | [Abdullah] | Approved, applied to the spec. Build: not yet started |

## CR-001 details

| | |
|---|---|
| **Original requirement** | FR-ADM-008: Paid orders not packed within a time limit (default 48 hours, changeable in settings) are highlighted in red on the "To pack" list |
| **New status** | Deferred (DEC-071). DEC-066 is Superseded |
| **Modules affected** | 08-admin (FR-ADM-005 To pack row, FR-ADM-008, Settings screen), 01-scope-and-roles (permission matrix, Not in launch list) |
| **Questions affected** | OQ-033 (who can change the limit) is no longer needed for launch. Answer kept on record (Owner only) in case the feature returns |
| **Acceptance criteria affected** | None existed for FR-ADM-008. The "To pack" list still sorts oldest first (FR-ADM-005), so the oldest order is still at the top |
| **Implementation impact** | Less work: no time-limit setting, no highlight logic. No code existed yet |
| **Risks** | An order could wait longer unnoticed on busy days. Partly covered by the oldest-first sort |
| **Implementation work to revisit** | None, nothing built yet |

## CR-002 details (Rejected)

| | |
|---|---|
| **Original requirement** | DEC-020: marketing consent is a separate, **unticked** opt-in. FR-CHK-010 default state unticked |
| **Proposed change** | The checkout newsletter checkbox starts **ticked** |
| **Reason** | Fewer taps for the customer, more newsletter sign-ups |
| **Risks raised** | (1) Sri Lanka's Personal Data Protection Act defines consent as a freely given, specific, informed and unambiguous indication by written declaration or affirmative action. A pre-ticked box is unlikely to count. (2) The core processing rules (Part I) take effect on **1 January 2027** (Extraordinary Gazette No. 2498/16), about three weeks after launch. (3) Customers can be as young as 10 (OQ-018). (4) People subscribed without choosing are more likely to mark emails as spam. Claude is not a lawyer; this was a plain reading, not legal advice |
| **Outcome** | Withdrawn by Abdullah on 2026-11-24. DEC-020 (unticked) is unchanged. Abdullah proposed a post-payment Yes / No card instead, now DEC-088 |

## CR-003 details (Approved, applied)

| | |
|---|---|
| **Original requirement** | DEC-087 / FR-CHK-010: an unticked newsletter checkbox directly under the email field at checkout |
| **Change** | The checkbox is removed. The post-payment bottom sheet (FR-CHK-015) is the main sign-up point, with the email Join line (FR-CHK-016) as backup |
| **Reason** | Checkout gets one element lighter. Customers are asked at a better moment, right after paying |
| **New status** | FR-CHK-010 Superseded. DEC-087 Superseded by DEC-090 |
| **Modules affected** | 04-cart-checkout (FR-CHK-006 contact section, FR-CHK-010, FR-CHK-013), 06-orders (FR-ORD-002 newsletter answer sources), 01-scope-and-roles (Should have, Not in launch) |
| **Acceptance criteria affected** | FR-CHK-010 criteria retired. FR-CHK-015 and FR-CHK-016 criteria unchanged |
| **Implementation impact** | Less work. No checkbox, no setting for it. No code existed yet |
| **Risks** | Fewer sign-ups from customers who leave the confirmation page fast and ignore the email line. Small, since they are asked twice |
| **Implementation work to revisit** | None, nothing built yet |

## CR-004 details (Approved, applied)

| | |
|---|---|
| **Original requirement** | DEC-097 / FR-MKT-002: when a variant comes back in stock, every active alert for it is sent at once, one email per alert |
| **Change** | When the first alert for an email address becomes due, wait 45 minutes (flat), add every other alert for that email that becomes due in that time, then send one email listing all of them (DEC-102) |
| **Reason** | Came out of Abdullah's email volume review (10 §5). Staff restock variants one after another, so one customer could get several emails within minutes |
| **Options considered** | 15 minutes flat; 15 minutes restarting on each change, capped at 1 hour; 30, 45 or 60 minutes flat. Abdullah chose 45 minutes flat because entering stock takes staff time |
| **Modules affected** | 10-marketing-notifications (FR-MKT-002, FR-MKT-004 subject and layout, alert data statuses). 08-admin unaffected (waiting counts still count Active alerts) |
| **Acceptance criteria affected** | FR-MKT-002: "all 4 get one email" now arrives about 45 minutes later. New criteria added for grouping two variants and for alerts more than 45 minutes apart |
| **Implementation impact** | A scheduled job or delayed queue per email address, a "Due" alert status, and a stock re-check just before sending (Proposed). About half a day more. No code existed yet |
| **Risks** | The item can sell out again in the 45 minutes, especially since the shop and website may share stock (OQ-001). The re-check before sending (Proposed) keeps people from being emailed about something already gone |
| **Implementation work to revisit** | None, nothing built yet |

## CR-005 details (Approved, applied)

| | |
|---|---|
| **Original record** | 01 §1 "Not in launch": Courier API integration, Koko, Mintpay belong to a higher package. 00 §7 listed Koko / Mintpay as excluded |
| **Change** | Koko (buy now, pay later) is part of the Starter package. It is **not** live on 2026-12-10 and is added in a release straight after launch, as soon as Koko's merchant approval comes through (DEC-120, FR-PAY-011). Mintpay and courier API integration are unchanged |
| **Reason** | Abdullah confirmed on 2026-11-26 that Koko is a Starter feature |
| **Modules affected** | 01-scope-and-roles (After launch and Not in launch tables), 00-product-overview §7, 05-payments (new FR-PAY-011, FR-PAY-001, FR-PAY-002, FR-PAY-009). Later: 04-cart-checkout (payment choice on the checkout page), 06-orders (payment method on orders), 08-admin (Koko orders in lists and reports) |
| **Acceptance criteria affected** | None yet. Criteria to be written once OQ-044 to OQ-046 are answered |
| **Implementation impact** | A second payment flow next to PayHere with its own server confirmation. The launch build is not affected, because FR-PAY-002 already keeps a payment method field and the statuses after Paid are shared. Effort unknown until Koko's integration documents are available |
| **Risks** | (1) Koko merchant approval takes time, so "as soon as possible" depends on it (OQ-044). (2) Store-credit-only refunds clash with instalment payments: a customer who cancels gets credit but may still owe Koko (OQ-045). (3) Koko's checkout may take longer than the 10-minute stock hold (OQ-046). (4) Since this is promised as part of Starter, the client will expect it soon after launch |
| **Implementation work to revisit** | None, nothing built yet |

## CR-006 details (Approved, applied)

| | |
|---|---|
| **Original requirement** | FR-CAT-010: each product has one fit value. The list of values is fixed and managed by developers at launch |
| **Change** | Staff can add new fit values in the admin (DEC-133). The client sends his current fits as the starting list (OQ-021) |
| **Reason** | Abdullah: the shop should add fits as it likes, without a developer |
| **Modules affected** | 02-product-catalog (FR-CAT-010), 08-admin (screen list), 01-scope-and-roles (permission matrix) |
| **Acceptance criteria affected** | New criteria added to FR-CAT-010 |
| **Implementation impact** | A small "Fits" list screen like Categories. A few hours of work. No code existed yet |
| **Risks** | Near-duplicate fits ("Slim" and "Slim fit") split the filter. Mitigated by unique names, not case-sensitive (Proposed) |
| **Implementation work to revisit** | None, nothing built yet |

## CR-007 details (Approved, applied)

| | |
|---|---|
| **Original requirement** | FR-ORD-007: staff can cancel a Paid or Packed order, and "the stock, credit and refund effects are the same as FR-ORD-006", so every cancellation was refunded as a store credit code (DEC-052) |
| **Change** | The refund depends on who started the cancellation (DEC-135). **Customer asked** (Request cancellation button, or by contacting the shop): store credit code, unchanged. **Shop's own reason** (out of stock, price error, significant delivery delay, events outside the shop's control, other shop reasons): money refund to the original payment method |
| **Reason** | Abdullah: the shop is liable when it cannot supply what the customer paid for. The policy templates already promised a money refund in these cases |
| **Modules affected** | 06-orders (FR-ORD-006 note, FR-ORD-007, FR-ORD-008 emails), 05-payments (FR-PAY-009, FR-PAY-007 note), 07-shipping-returns (FR-CRD-001), policy-pages-brief. To check next time touched: 08-admin (cancel screen, Needs attention card), 01 §4 (no permission change expected) |
| **Acceptance criteria affected** | New criteria in FR-ORD-007 for the two reason types |
| **Implementation impact** | Cancel dialog needs a reason list that sorts into "customer asked" or "shop reason". Shop-reason cancellations create no credit code and raise a "Refund due" flag for the Owner, since only the Owner records money refunds (DEC-061). A new email variant for "cancelled by the shop". Small. No code existed yet |
| **Risks** | (1) Staff could pick a "customer asked" reason for a shop problem to avoid a money refund. The weekly cancellation summary (FR-ADM-009) shows reasons to the Owner. (2) Under shared stock (DEC-121) these refunds will happen, so PayHere refund fees, if any, fall on the shop |
| **Implementation work to revisit** | None, nothing built yet |
| **Related open item** | OQ-023 (payment arrives after the hold and the item has sold) is likely to follow the same rule, but stays open until Abdullah says so |

## CR-008 details (Approved, applied, shop visit Proposed)

| | |
|---|---|
| **Original requirement** | DEC-074 / FR-RET-003: customers start exchanges by phone or in the shop only |
| **Change** | Customers ask by **email or WhatsApp**, and can also **phone** (DEC-136). Staff still create the exchange in the admin with all six accuracy rules of FR-RET-003. Visiting the shop is kept as Proposed until Abdullah confirms |
| **Reason** | Abdullah: people mostly message rather than call now |
| **Modules affected** | 07-shipping-returns (FR-RET-003), policy-pages-brief, Return & Refund Policy §6 and §7. Damaged item reports also move to email or WhatsApp with photos |
| **Acceptance criteria affected** | None. The admin form and its criteria do not depend on the channel |
| **Implementation impact** | None in the system. The shop needs a WhatsApp number and an inbox that are checked daily |
| **Risks** | DEC-074 chose phone because many customers are not comfortable writing in English. WhatsApp voice notes and the phone option cover that. Requests can now arrive in three places, so staff must check all of them |
| **Implementation work to revisit** | None |

## CR-009 details (Approved, applied)

| | |
|---|---|
| **Original requirements** | FR-ORD-003: "Cancelled is only possible from Paid or Packed. Once Shipped, an order cannot be cancelled." FR-ORD-006 and FR-ORD-007: "Stock goes back automatically" on every cancellation |
| **Change** | (a) A **Shipped** order can be cancelled with one of two reasons: "Returned undelivered: customer" (store credit minus the delivery fee and any return charge, DEC-138) or "Returned undelivered: courier or shop" (money refund including the delivery fee, DEC-139). (b) While the shop arranges a **re-delivery**, the order stays Shipped and staff replace the courier and tracking number; no stock change, no refund (DEC-148). (c) Stock on cancellation follows 03-inventory FR-INV-008: back automatically, except "Out of stock" (no change, DEC-145, DEC-147) and returned undelivered items (staff answer "Yes, sellable / No, damaged", FR-INV-009) |
| **Reason** | DEC-138 and DEC-139 set refunds for undelivered parcels, but FR-ORD-003 gave no way to record them. Abdullah chose cancellation over a new "Returned undelivered" status (Claude's recommendation) on 2026-11-30, with re-delivery keeping the order Shipped. Putting stock back for a missing item would create stock that does not exist |
| **Options considered** | A new "Returned undelivered" status with re-deliver or close (Claude rec.); cancel after Shipped with a reason (chosen) |
| **Modules affected** | 06-orders (FR-ORD-002, FR-ORD-003, FR-ORD-004, FR-ORD-006, FR-ORD-007, FR-ORD-008), 03-inventory (FR-INV-008, FR-INV-009). To check next time touched: 08-admin (cancel dialog reasons, return charge field, replace tracking action), 05-payments FR-PAY-009 (money refunds now also for courier or shop undelivered cases), 07-shipping-returns FR-CRD-001 (credit value minus delivery fee and return charge), policy-pages-brief and Return & Refund Policy §11 (already match DEC-138 and DEC-139) |
| **Acceptance criteria affected** | FR-ORD-003 (Cancel on Shipped offers only the two reasons; tracking replacement), FR-ORD-007 (two new criteria for undelivered refunds, Out of stock keeps stock unchanged) |
| **Implementation impact** | Cancel dialog shows different reasons by status; a return charge field for the customer-caused case; a "Replace tracking" action on Shipped orders that keeps the old number in history; stock logic by reason. About half a day. No code existed yet |
| **Risks** | (1) Sales reports must treat these cancellations like any other cancellation, or shipped-then-cancelled orders will still count as sales. (2) Staff might cancel before contacting the customer, losing a re-delivery. Covered in the staff guide (client-handover) |
| **Implementation work to revisit** | None, nothing built yet |

## CR-010 details (Approved, applied)

| | |
|---|---|
| **Original requirements** | DES-001: "The UI uses only the tokens above. Product photos supply all the colour on the page." 11 §2: "No brand colour in the UI." `--color-black` #000000 and `--color-ink` #0D0E0E (measured from the reference). All approved by DEC-153 |
| **Change** | (a) All black is Luxury Black `#141414` (DES-101). (b) New token `--color-accent` Champagne `#B49C7C`, allowed only on black areas: announcement bar text, black-hero eyebrow and rule, home brand strip, logo detail on black (DES-102). (c) New home section: brand strip before the footer (DES-022). (d) Logo: the client's secondary logo, versions listed (DES-103). (e) Warm Ivory, Muted Bronze and the logo golds are not used in the UI (DEC-157) |
| **Reason** | The client supplied its brand colours and logo. Abdullah wants the site to carry the brand without losing the photo-led monochrome look |
| **Options considered** | (a) Monochrome plus a small champagne accent (Claude rec., chosen); (b) warmer site with ivory backgrounds (needs darker grey and green tokens); (c) fully branded with gold buttons (contrast problems, loud for streetwear). Abdullah chose (a) after reviewing a reference landing page with a switch to (b) |
| **Modules affected** | 11-design-system (§1.1, §2, §3.1, new §3.1.1, DES-004, DES-010, DES-012, §5.2 DES-020 and new DES-022, §6.1, §7, §11 code, §12, §13.2, §15). `dev-handover/CLAUDE.md` (rules table, not-built list). No behaviour in modules 01 to 10 changes |
| **Acceptance criteria affected** | Visual only. New checks: no champagne on white or `#F7F7F7`; every black in the CSS is `#141414`; announcement bar and brand strip text pass 4.5:1 |
| **Implementation impact** | Token values and one new home section. A few lines of CSS and one component. No code existed yet |
| **Risks** | (1) The client's accent labels were unclear; only Black, White and Champagne are used, so no impact. (2) A redrawn logo needs the client's OK (OQ-059). (3) The Design System artifact "I-BRANDZ" was updated to match on 2026-11-30 (tokens, accent rules, BrandStrip); 11 still wins if they ever differ |
| **Implementation work to revisit** | None, nothing built yet |

## CR-011 details (Approved, applied)

| | |
|---|---|
| **Original requirements** | All of 10-marketing-notifications at launch (DEC-156). 01 §1 rows for GA4, Meta Pixel with cookie banner, back-in-stock alerts and the subscriber list |
| **Change** | Release split (DEC-158). **Launch:** Notify me form and saved alerts, waiting counts, footer sign-up, bottom sheet, Join line, consent records. **P9, about one week after launch:** alert sending, the Owner's subscriber screen, marking unsubscribed and CSV export, cookie bar, GA4, Meta Pixel and the purchase event. When sending goes live, every Active alert on an in-stock variant becomes due at once (DEC-159) |
| **Reason** | Development starts on 2026-12-02 with launch around 2026-12-10. Claude suggested letting exchanges and admin home pages slip; Abdullah kept the admin home pages at launch and chose newsletter, back-in-stock sending and analytics instead |
| **Options considered** | (a) Slip everything in those three areas, sign-ups included; (b) keep the cheap sign-up parts at launch and slip only sending, the subscriber screen and analytics (Claude rec., chosen). (b) keeps launch-week sign-ups from social traffic, when the list grows fastest |
| **Modules affected** | 10 (§1, new §1.1, FR-MKT-002 to FR-MKT-004, FR-MKT-008, FR-MKT-009, FR-MKT-012 to FR-MKT-015, §7), 01 §1, 08 §4 Subscribers row, policy-pages-brief, open-questions (OQ-034, new OQ-060). Repo dev files (`CLAUDE.md`, `docs/dev/`). 04 and 06 unchanged |
| **Acceptance criteria affected** | New FR-MKT-002 criterion for the first run. All others unchanged; P9 criteria are tested in P9 |
| **Implementation impact** | About 1.5 to 2 days of work moves after launch. The M0 data model keeps every P9 field, so P9 needs no migration |
| **Risks** | (1) Restocks in launch week send no alerts; nobody loses their place (DEC-159). (2) No visitor or ad tracking in launch week. If the client runs Meta ads then, results cannot be measured (OQ-060). (3) Unsubscribe requests that week are noted by hand until the screen ships. (4) These are Starter features, so the client must be told they arrive about a week after launch |
| **Implementation work to revisit** | None, nothing built yet |

## CR-012 details (Approved, applied, reversed by CR-013)

| | |
|---|---|
| **Original** | DEC-118 / NFR-TECH-001: Next.js for the site and admin, built as one app (dev handover `CLAUDE.md`, 2026-11-30). FR-ADM-001: admin at `/admin` on the same site |
| **Change** | Two Next.js apps in one repository: `apps/shop` (customer site, PayHere notification, timed jobs) and `apps/admin` (own subdomain, own session cookie). All business logic and database access live in one shared package, so stock, holds, credit and audit rules exist once (DEC-160) |
| **Reason** | Abdullah wants the admin separated from the public site |
| **Options considered** | (a) One app (Claude rec.: shared stock logic in one place, fastest to build); (b) two apps sharing one core package (chosen); (c) two separate repositories (rejected by both: stock and credit logic would be copied and drift) |
| **Modules affected** | 09 (NFR-TECH-001, NFR-HOST-001), 08 (FR-ADM-001 address), open-questions (OQ-043 host needs). Repo: `CLAUDE.md`, `docs/tech/architecture.md`, `docs/dev/`, CI. No customer-facing behaviour changes |
| **Acceptance criteria affected** | None. FR-ADM-001 criteria still apply on the admin's own address |
| **Implementation impact** | About half a day to a day across M0 and P1. Done in M0 (PR #1). Shop pages do not cache catalog, stock or price, because the admin cannot clear the shop's cache |
| **Risks** | (1) The host must run two apps, an admin subdomain and the scheduler (OQ-043). (2) Production photo storage must be shared object storage unless both apps run on one server. (3) Both apps must always deploy together from the same commit. (4) No catalog caching may make the speed target (NFR-PERF-001) harder; a signed revalidate route is the fallback |
| **Implementation work to revisit** | M0 restructured before merge. Nothing else built |

## CR-013 details (Approved, applied)

| | |
|---|---|
| **Original** | CR-012 / DEC-160: two Next.js apps (`apps/shop`, `apps/admin`) in an npm workspaces repo, admin on its own subdomain |
| **Change** | One Next.js app: customer pages plus `/admin`, PayHere notification and timed jobs in the same app. All business logic stays in one shared folder of server helpers; only that folder uses the database (DEC-161). The data model and first migration do not change |
| **Reason** | Abdullah decided one app is simpler to host, deploy and run, with the launch days away |
| **Options considered** | (a) Keep two apps (more isolation, but two deploys, two processes, an admin subdomain and shared photo storage); (b) one app (chosen, Claude's original recommendation) |
| **Modules affected** | 09 (NFR-TECH-001, NFR-HOST-001), 08 (FR-ADM-001 address), open-questions (OQ-043). Repo: `CLAUDE.md`, `docs/tech/`, `docs/dev/`, CI, package layout. No customer-facing behaviour changes |
| **Acceptance criteria affected** | None. FR-ADM-001 criteria apply at `/admin` |
| **Implementation impact** | M0 (PR #1, not merged) is restructured from two apps into one before merge, about half a day. Nothing else built. Removes the CR-012 risks: one deploy, one process, no admin subdomain, no cross-app cache problem |
| **Risks** | (1) A bug in a public page shares a process with the admin, so the server-side role check on every admin action (FR-ROL-001) matters even more. (2) The admin session cookie is sent to every page of the site; it stays HttpOnly, Secure and SameSite=Strict. (3) A heavy admin task (for example the Excel import) runs on the same server as the shop |
| **Implementation work to revisit** | PR #1 only |

## CR-014 details (Approved, applied, reversed by CR-015)

| | |
|---|---|
| **Original requirement** | DEC-069 / FR-ADM-001: 5 wrong passwords in a row lock the account for 15 minutes |
| **Change** | Lockout duration is 5 minutes, not 15. Nothing else in DEC-069 changes: the 10-character password minimum and the 5-wrong-attempts trigger stand as written |
| **Reason** | PR #11 (P1-01) built the lockout at 5 minutes. On review, Abdullah confirmed 5 minutes is the value to keep, rather than correcting the build to match the 15-minute figure in the spec |
| **Modules affected** | 08-admin (FR-ADM-001 bullet and acceptance criteria) |
| **Acceptance criteria affected** | FR-ADM-001: "the 6th attempt within 15 minutes is refused" becomes "within 5 minutes" |
| **Implementation impact** | None: the build already matched the changed value |
| **Risks** | A shorter lockout is somewhat easier to brute-force across the window (12 lockout cycles an hour instead of 4), partly offset by the account still needing the right password at the end of each cycle. Not flagged as blocking since this is an internal staff-only login, not customer-facing |
| **Implementation work to revisit** | None |
| **Outcome** | Reversed the same day by CR-015: the 5-minute figure was not kept |

## CR-015 details (Approved, applied)

| | |
|---|---|
| **Original requirement** | DEC-069 (original): 15 minutes. DEC-164 / CR-014 (same day, now reversed): changed to 5 minutes |
| **Change** | Lockout duration reverts to **15 minutes**. The 10-character password minimum and the 5-wrong-attempts trigger are unaffected and were never in question |
| **Reason** | Abdullah decided the shorter window was not worth the brute-force trade-off CR-014 had flagged, for a login with no customer-facing upside |
| **Approved by** | [Abdullah] |
| **Modules affected** | 08-admin (FR-ADM-001 bullet and acceptance criteria, reverted to the 15-minute wording) |
| **Acceptance criteria affected** | FR-ADM-001: "the 6th attempt within 5 minutes is refused" reverts to "within 15 minutes" |
| **Implementation impact** | Done. The lockout constant and its test were changed to 15 minutes before PR #11 merged (checked on `dev` 2026-12-14: `LOGIN_LOCK_MS` is 15 minutes in `src/core/auth/login.test.ts`) |
| **Risks** | None beyond the one CR-014 already named (brute-force exposure), which this change removes |
| **Implementation work to revisit** | None |

## CR-016 details (Approved, applied)

| | |
|---|---|
| **Original requirement** | FR-CAT-011: "A product that has appeared in any order cannot be deleted, only moved to Draft" (so a never-ordered product could be deleted). 01 §4: "Create, edit, publish, unpublish, delete products" for both roles (DEC-054). FR-CAT-002: "move or archive its products" |
| **Change** | No product can be deleted at launch. Staff hide a product by moving it to Draft; hiding a Published product needs a confirm step (DEC-179). FR-CAT-002 now says to move products to another category before deleting a category, since there is no archive state |
| **Reason** | P2 planning found that stock movements, holds and back-in-stock alerts point at the variants, and data-model.md says nothing staff did is hard-deleted. In practice every imported product gets an "Initial import" movement, so even "never ordered" products would have history. Abdullah first asked for both delete and hide with a second check, then chose hide only for now |
| **Approved by** | [Abdullah] |
| **Modules affected** | 02 (FR-CAT-002, FR-CAT-011), 01 §4 (Products row) |
| **Acceptance criteria affected** | FR-CAT-011 gains: Hide then Cancel keeps the product Published; there is no Delete action on any admin product page |
| **Implementation impact** | No schema change (ProductStatus stays DRAFT and PUBLISHED). P2 issue p2-05 builds Hide with the confirm step. The comment on `products.manage` in `src/core/auth/permissions.ts` still says "delete" and should be updated in p2-05 |
| **Risks** | The product list keeps growing with hidden products. A Draft filter on the product list (p2-05) keeps it usable. A real delete or archive can be added later as a small change |
| **Implementation work to revisit** | None built yet |

## CR-017 details (Approved, applied)

| | |
|---|---|
| **Original requirement** | FR-CAT-012: "SKUs are unique and never change once created, even if a category, colour or size is renamed." DEC-174: the colour code is "fixed once a variant uses it" |
| **Change** | While a product has never been published (`publishedAt` empty), renaming a colour rebuilds that colour's code and its SKUs, using the DEC-174 rules (first 3 letters, number on a clash). From the first publish onward, SKUs are fixed, also after the product goes back to Draft. Only the renamed colour changes. The product page shows "SKUs are fixed after the first publish." (DEC-180) |
| **Reason** | Found while building p2-03: with SKUs fixed from the first save, a typo like "Balck" gives `...-BAL-...` forever |
| **Approved by** | [Abdullah] |
| **Options considered** | (a) keep fixed from the first save; (b) lock at first publish (chosen, Claude rec.); (c) staff type the colour code until locked |
| **Modules affected** | 02 (FR-CAT-012). Category codes unchanged (DEC-173: fixed when the category is saved). 03 FR-INV-011 unchanged: imported products are Drafts, so their colour typos can be fixed before publishing |
| **Acceptance criteria affected** | FR-CAT-012 gains three criteria (rename before publish changes the SKU, rename after any publish does not, clash rule on rename) |
| **Implementation impact** | p2-03 (PR open on issue #24): the save path rebuilds the renamed colour's code and its variants' SKUs when `publishedAt` is null, inside the same transaction; a note on the product page; new tests. No schema change. p2-05 sets `publishedAt` on the first publish, which is what locks the SKUs |
| **Risks** | Shop sales and stock movements recorded on a Draft before its first publish still point at the right variant, but their screens show the new SKU. Acceptable, since the variant is the same item |
| **Implementation work to revisit** | p2-03 PR before merge |

## CR-018 details (Approved, applied)

| | |
|---|---|
| **Original requirement** | FR-CAT-009: charts are uploaded as an image (JPG, PNG or WEBP), with no size rules and no stored dimensions |
| **Change** | Width and height in px are saved at upload. Uploads narrower than 750 px are refused ("Size chart must be at least 750 px wide."). Max 5 MB. The site requests 750 or 1080 px copies on phones and 1020 px in the laptop drawer. Client guidance 1080 x 1350 portrait (DEC-182) |
| **Reason** | Found while building p2-04: the schema had no width or height for size charts, so NFR-PERF-003's reserved space could not work for the size guide |
| **Approved by** | [Abdullah] |
| **Modules affected** | 02 (FR-CAT-009). 09 NFR-PERF-003 unchanged, now also met by size charts. Staff guide notes get the client guidance |
| **Acceptance criteria affected** | FR-CAT-009 gains two criteria (700 px upload refused; dimensions saved and space reserved) |
| **Implementation impact** | p2-04: add `width` and `height` (whole numbers) to the size chart record with a migration, fill them from the upload result, check the 750 px minimum, use them in the size guide image. Existing rows: none in production |
| **Risks** | A client with only a small chart image must remake it. Low, since the client is making the charts for launch anyway |
| **Implementation work to revisit** | p2-04 PR before merge |

## CR-019 details (Approved, applied)

| | |
|---|---|
| **Original requirement** | FR-INV-004: the clash check looks for "an online order that is not yet packed", then says "If they belong to a Paid or Packed order" |
| **Change** | Only live PayHere holds and Paid orders count. A Packed order is treated as "no order" (the screen caps the line with "Only N in stock"). When several could own the piece, the newest loses it: holds first, newest first, then Paid orders, newest first. Each one named gets its own flag or hold mark (DEC-187) |
| **Reason** | The two phrases contradicted each other. A Packed order's piece is sealed in a parcel, so a shelf piece cannot be it. Older orders are packed first, so taking the piece from the newest one keeps the oldest orders whole |
| **Approved by** | [Abdullah] |
| **Modules affected** | 03 (FR-INV-004, FR-INV-003 Undo). The manual "Item missing" flag on Paid or Packed orders (FR-INV-004 last bullet) is unchanged |
| **Acceptance criteria affected** | FR-INV-004 gains two criteria (newest of two Paid orders named; Packed only gives "Only 0 in stock"). The existing criteria already use a Paid order |
| **Implementation impact** | p3b-07 only. Not built yet |
| **Risks** | If staff mark an order Packed before the piece is actually in the parcel, a clash with it is not caught. Staff should press Packed only once the parcel is sealed (staff guide) |
| **Implementation work to revisit** | None |

## CR-020 details (Approved, applied)

| | |
|---|---|
| **Original requirement** | FR-PAY-006: on release (failed/cancelled payment, or 10-minute expiry) "the reservation is released", restoring the whole held quantity, with no exception for a unit marked "Already sold in shop" under FR-INV-004 |
| **Change** | A unit of the hold already marked "Already sold in shop" is never restored on release. Only the reservation's remaining, unmarked units are released back to stock |
| **Reason** | Raised as an open question (OQ-062) during the P3B-07 PR review: a marked unit already left the shelf through the shop sale that marked it (stock already at 0), so the blanket release rule would add it back, leaving stock one unit higher than what is actually on the shelf |
| **Approved by** | [Abdullah] |
| **Options considered** | (a) restore the whole reservation regardless of marks (original, rejected: creates phantom stock); (b) exclude marked units from release (chosen); (c) flag the hold/order for manual review instead of auto-adjusting (rejected: adds a manual step for something the system already knows) |
| **Modules affected** | 05-payments (FR-PAY-006), 03-inventory (FR-INV-004, cross-reference only, no rule change there) |
| **Acceptance criteria affected** | FR-PAY-006 gains two criteria (partial exclusion on a multi-unit hold; full exclusion on a single-unit marked hold) |
| **Implementation impact** | The hold-release code (wherever FR-PAY-006's release runs: scheduled job and/or stock-read check) must check each held unit's "Already sold in shop" mark before restoring it, rather than restoring the reservation's quantity as one number. Not yet built |
| **Risks** | None identified beyond the implementation needing to track marks per unit within a reservation, not just per reservation |
| **Implementation work to revisit** | None yet; raised before the release logic was built |

