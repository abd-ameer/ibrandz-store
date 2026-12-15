# Open Questions

**Last updated:** 2026-12-16

**Priority:** Blocking = cannot build that part reliably until answered · Major = big gap, answer before Baseline v1.0 · Minor = can wait. **Go-live** = does not block the build, but must be answered before launch.

The client-facing version of this list (wording to send Mr Rilwan) is in `client-handover/send-to-client.md`.

## Ask the client next (checklist for Abdullah)

- [ ] OQ-002 Courier rate card. **Placeholders in use for the build (DEC-152)**; real fees needed before go-live
- [ ] OQ-058 **Secondary logo** as SVG (white, one-colour black, square mark; DES-103), social links, WhatsApp number, phone and email
- [ ] OQ-059 Is the client OK with Abdullah redrawing the logo, and will he approve the final version?
- [ ] OQ-055 (rest) Home page headline and top bar wording (who changes it is settled, DEC-154)
- [ ] OQ-054 Product photos to the photo guide, and any lifestyle photos
- [ ] OQ-050 **In the Refund Policy draft:** when a customer cancels before shipping, store credit or a money refund?
- [ ] OQ-052 Can the Store Manager also make money refunds, or only the Owner?
- [ ] OQ-003 **Reminder:** free delivery above a certain order value?
- [ ] OQ-005 (rest) Who pays to send the replacement out on a size swap? (also a fill-in in the Refund Policy draft)
- [ ] OQ-008 Customer accounts wanted?
- [ ] OQ-013 (rest) Product count, product photos per colour, and the date the Excel sheet arrives (sheet format now set, DEC-150)
- [ ] OQ-016 What would count as success?
- [ ] OQ-021 Client to send the full list of fits he uses (staff can add more later, DEC-133)
- [ ] OQ-028 (rest) Are any items never returnable? (also a fill-in in the Refund Policy draft)
- [ ] OQ-029 Can a size swap also change colour? (also a fill-in in the Refund Policy draft)
- [ ] OQ-034 Meta Business account and Pixel ID: Abdullah is arranging it with the client and will confirm a date. Needed for P9, about one week after launch (CR-011)
- [ ] OQ-060 Will Meta ads run in launch week? If yes, the cookie bar and Pixel move back to launch (CR-011)
- [ ] OQ-035 Minimum order value?
- [ ] OQ-049 Domain and hosting: registered in whose name, who pays renewals
- [ ] OQ-044 **Start now:** Koko merchant registration (who applies, documents, fees, limits, timing)
- [ ] OQ-045 Koko orders: cancellations and returns under the store-credit-only rule
- [ ] OQ-039 SMS provider, sender name and cost per message for discount promotions: who sets it up and pays (post-launch)

## For Abdullah and Shazan to decide

- [ ] OQ-043 **Pick the host and the email service** (Abdullah). Photo storage settled: Cloudinary (DEC-162). Does not block local development
- [ ] OQ-023 Late payment after the 10-minute hold. **Kept open by Abdullah (2026-11-30).** Build only logs it and shows it on Needs attention until decided
- [ ] OQ-038 Where the SMS discount opt-in appears, and its wording (post-launch)
- [ ] OQ-040 Are the built-in newsletter sender and SMS promotions part of the Starter price or a paid add-on?
- [ ] OQ-046 Is the 10-minute stock hold long enough for Koko's checkout?
- [ ] OQ-061 **Order-confirmation email reconciliation for P5.** P1-03's email outbox sends `sendEmail()` only after the order transaction commits, so a crash between the commit and the send loses that email while the order itself still succeeds (no retry catches this, since nothing was ever queued). Does P5 need a reconciliation/outbox-retry step (for example a periodic job that finds orders with no corresponding sent/queued email and retries them), or is occasional silent loss of a confirmation email acceptable for launch?

## Waiting for Shazan's review

Abdullah has put these on hold for a later session (2026-11-30). Each is marked "Awaiting Shazan" in its module.

- [ ] DEC-119 / NFR-PERF-001 and NFR-PERF-002 Performance targets (page speed, cart)
- [ ] OQ-023 Late payment after the 10-minute hold (FR-PAY-007)

(DEC-118 tech stack was approved by Abdullah on 2026-11-30, and NFR-PERF-003 photos on 2026-12-08 (DEC-163). Neither is waiting any more.)

## Shared with other parties

- [ ] OQ-015 PayHere merchant approval timing (depends on business registration and OQ-036)
- [ ] OQ-018 Privacy for under-18s (parked, DEC-117). Policy wording now settled by DEC-137 (site intended for adults)

## Parked for 09-non-functional (start here when that module continues)

| ID | Item | Raised in | Raised |
|---|---|---|---|
| NFR-PARK-001 | Set a measurable page-speed target that gets tested, not left to chance. Includes the cart: it must show straight away from what is saved in the browser, then check prices and stock with one small background request and update only the lines that changed, so opening the cart never slows the page down (FR-CHK-004). Abdullah's concern: the cart must not make the site load slowly | Cart and checkout discussion. **Moved into 09 as NFR-PERF-001 to NFR-PERF-003** | 2026-11-24 |
| NFR-PARK-002 | How long closed back-in-stock alerts (sent, expired, stopped) keep the email address before it is deleted. Settle together with the other data retention rules (newsletter consent records, orders) | 10, FR-MKT-001 to FR-MKT-005 | 2026-11-24 |

## Register

| ID | Question | Priority | Who answers | Affects | Raised |
|---|---|---|---|---|---|
| OQ-002 | How are delivery fees charged? Expected 2 to 3 categories. Which districts go in each, what is each fee, and does weight matter? **Placeholder fees approved for the build (DEC-152): Colombo LKR 350, Gampaha and Kalutara LKR 400, rest LKR 450.** Real rate card still needed | **Go-live** (was Blocking) | Client via Abdullah | 04, 07 | 2026-11-24 |
| OQ-003 | Should delivery be free above a certain order value? Not at launch for now (DEC-024), but worth offering. | Minor | Client via Abdullah | 04, 07 | 2026-11-24 |
| OQ-005 | **Partly answered (DEC-122):** the customer pays to send an item back for a change of mind or wrong size, the shop pays when at fault. **Still open:** on a size swap, who pays to send the replacement out to the customer? | Major | Client via Abdullah | 07 | 2026-11-24 |
| OQ-008 | Does the client want optional customer accounts at all, now or later? Accounts must never be required to buy. | Minor (deferred) | Client via Abdullah | 04, 06 | 2026-11-24 |
| OQ-013 | **Partly answered (DEC-130, DEC-150):** products and stock come as an Excel sheet in the approved format, loaded once by script. **Still open:** how many products, when the sheet arrives, and product photos for every colour. | Major | Client via Abdullah | 02, 03, Launch | 2026-11-24 |
| OQ-015 | When will the PayHere merchant account be approved? Needed before go-live, not for development. The application needs the three policy pages live first (DEC-085, OQ-036). | Major (go-live) | Abdullah / client | 05, Launch | 2026-11-24 |
| OQ-016 | What would the client call success? For example orders per month in the first 3 months. | Minor | Client via Abdullah | 00 | 2026-11-24 |
| OQ-018 | Customers start from around age 10 (teens can buy). Do we need any age-related handling for the newsletter sign-up, back-in-stock box or cookie consent under Sri Lanka's Personal Data Protection Act? **Parked by Abdullah on 2026-11-24 (DEC-117): nothing built at launch.** On 2026-11-27 Abdullah decided the site is intended for adults and the policies say so (DEC-137); still no age check. | Deferred | Abdullah / client | 09, 10 | 2026-11-24 |
| OQ-021 | Which fit values does the shop use? Slim and Regular are confirmed. **The client will send his full list.** Staff can add more fits later themselves (DEC-133), so this only sets the starting list. | Major | Client via Abdullah | 02 | 2026-11-24 |
| OQ-023 | If PayHere confirms a payment after the 10-minute reservation has expired and an item has sold to someone else, what happens? Recommended handling is in FR-PAY-007 (Paid with Needs attention flag, one email to the customer, Owner offers swap, restock wait or refund). Abdullah accepts it for now but wants to agree it with Shazan. DEC-135 (money refund when the shop cancels) likely settles the refund part, and the "Item missing" handling in 03 (DEC-144, DEC-151) may fit this case too. | Blocking (for FR-PAY-007 only) | Abdullah and Shazan | 05, 06 | 2026-11-24 |
| OQ-028 | **Partly answered (DEC-122):** items must be unworn, unwashed, with tags on. **Still open:** are any items never returnable? | Minor | Client via Abdullah | 07 | 2026-11-24 |
| OQ-029 | Can a size swap also change colour within the same product (for example Black M to White L)? | Minor | Abdullah / client | 07 | 2026-11-24 |
| OQ-034 | The client needs to create a Meta Business account and send the Pixel ID for the launch Pixel (DEC-076). Since CR-011 it is needed for the P9 release about one week after launch, not launch day. **Abdullah is arranging it with the client and will confirm a date (2026-11-27).** | Major (P9 release) | Client via Abdullah | 10, Launch | 2026-11-24 |
| OQ-060 | Will the client run Meta ads in launch week? Without the cookie bar and Pixel (moved to P9 by CR-011) ad results cannot be measured that week. If yes, those two move back to launch | Major | Client via Abdullah | 10, 01 §1, CR-011 | 2026-12-02 |
| OQ-035 | Is there a minimum order value? None for now (DEC-086). | Minor | Client via Abdullah | 04 | 2026-11-24 |
| OQ-038 | Discount promotions go by SMS after launch (DEC-104) and need their own opt-in for the mobile number. Where does it appear (bottom sheet, footer, a separate page) and what does it say? | Minor (post-launch) | Abdullah | 04, 10 | 2026-11-24 |
| OQ-039 | SMS discount promotions need a Sri Lankan SMS provider account, a registered I-BRANDZ sender name and a cost per message. Who sets this up, who owns the account and who pays for messages? | Minor (post-launch) | Client via Abdullah | 10 | 2026-11-24 |
| OQ-040 | The built-in newsletter sender (DEC-103) and SMS promotions (DEC-104) go beyond what the Starter package listed. Are they included in the current price, or a paid add-on agreed with the client? | Major (scope) | Abdullah (with client) | 01, 10 | 2026-11-24 |
| OQ-043 | Which host will run the site, and which email service sends the emails? Abdullah will pick them (host target was 2026-12-03). Check commercial-use terms, scheduled job limits, database hosting and server region (09 §3). It runs one Node.js app (CR-013). **Photo storage answered 2026-12-08: Cloudinary (DEC-162, NFR-STOR-001)**, so the host no longer needs a lasting disk for photos. Does not block local development (tech stack approved, DEC-118). | Major (go-live) | Abdullah | 09, Launch | 2026-11-24 |
| OQ-044 | Koko is in Starter and comes straight after launch (DEC-120). Who applies for the Koko merchant account, which documents are needed (likely the same business registration as PayHere), what fee or commission Koko charges and who pays it, what Koko's minimum and maximum order values are, and how soon can it be approved? Start now so it is not the delay. | Major (Koko release) | Client via Abdullah | 05, Launch | 2026-11-26 |
| OQ-045 | Refunds are store credit only for cancellations and change-of-mind returns (DEC-026, DEC-052). Abdullah's understanding is that Koko handles Koko refunds. **Koko's help pages say Koko only refunds after the shop starts the refund in the Koko Merchant Operator Portal; Koko then returns the money to the customer's bank card.** So the shop still decides. For a Koko order that is cancelled or returned, does the shop (a) give store credit as usual, while the customer keeps paying Koko instalments, or (b) start a Koko refund? Recommended: (b) for Koko orders, since (a) leaves the customer paying for something they no longer have. Confirm with Koko's merchant agreement. Shop cancellations already get a money refund (DEC-135). | Blocking (Koko release) | Client via Abdullah | 05, 06, 07 | 2026-11-26 |
| OQ-046 | Koko's checkout may need a first-time sign-up and verification. Is the 10-minute stock hold (FR-PAY-006) long enough, or does Koko need a longer hold? Check once Koko's integration documents are available. | Minor (Koko release) | Abdullah and Shazan | 05 | 2026-11-26 |
| OQ-049 | The developer team provides the domain and hosting (DEC-131). Is the domain registered in the client's or the business's name (recommended, so he owns it)? Who pays yearly renewals, and is the first year included in the quote? | Major | Client via Abdullah | 09, Launch | 2026-11-27 |
| OQ-050 | When a **customer** asks to cancel a paid order before it ships, do they get a store credit code (the current approved rule, DEC-052, which was the client's own request) or a full money refund? Abdullah leans towards a money refund and put it to the client as a fill-in in the Refund Policy draft (`[REFUND WHEN YOU CANCEL]`). **Until the client answers, DEC-052 (store credit) stays the rule.** A change to money would need a change request touching FR-ORD-006, FR-ORD-007, FR-CRD-001, FR-PAY-009 and FR-ORD-008. | Major | Client via Abdullah | 05, 06, 07, policies | 2026-11-27 |
| OQ-052 | Only the Owner can make and record money refunds (DEC-061). Now that shop cancellations get a money refund (DEC-135), missing items are refunded by bank transfer (DEC-151) and the Store Manager can cancel orders (DEC-126), should the Store Manager also be able to refund, or should the Owner keep refunds with a "Refund due" flag (FR-ORD-007, Proposed)? Abdullah will ask the client. | Major | Client via Abdullah | 01 §4, 05, 06, 08 | 2026-11-27 |
| OQ-054 | **Photos.** Who shoots and edits product photos to the photo guide (11-design-system DES-100), and does the client have lifestyle photos for the hero and category tiles? Extends OQ-013. Build uses the black-hero fallback until photos arrive | Major (go-live, not the build) | Client via Abdullah | 02, 11, Launch | 2026-11-30 |
| OQ-055 | **Home page content.** **Partly answered (DEC-154):** the developer sets the text at launch and changes it on request, no admin editor. **Still open:** the hero headline, photo and the announcement bar wording (or leave the bar out) | Minor (go-live) | Abdullah (wording with the client) | 11 | 2026-11-30 |
| OQ-058 | **Brand assets and contact details.** The client's **secondary logo** (chosen by Abdullah, DEC-157) as SVG: white or light version, one-colour black version, square mark for the favicon and PayHere (11 DES-103), Instagram, Facebook and TikTok links, WhatsApp number, phone and email | Major (go-live) | Client via Abdullah | 11, 06 (WhatsApp button), Launch | 2026-11-30 |
| OQ-059 | **Logo redesign.** Abdullah may redraw the client's logo and brand assets to fit the site (DEC-157). A changed brand mark is the client's decision: is Mr Rilwan OK with it, and does he approve the final version before it goes live? The original secondary logo can be used until then | Major (go-live) | Client via Abdullah | 11, Launch | 2026-11-30 |
| OQ-061 | **Order-confirmation email reconciliation for P5.** P1-03 built the email outbox so `sendEmail()` runs only after the order transaction commits. If the process crashes between the commit and the send, the order still succeeds but its confirmation email is lost: nothing was ever queued, so the outbox retry (built in P1-03) never sees it. Does P5 need a reconciliation step (for example a periodic job comparing orders against sent/queued outbox records and re-queuing any with none), or is the rare silent loss of a single confirmation email acceptable for launch? | Major | Abdullah and Shazan | 05, 06, P5 | 2026-12-14 |

## Answered

| ID | Question | Answer | Date | Decision |
|---|---|---|---|---|
| OQ-062 | Releasing a hold marked "Already sold in shop" overcounts stock by one (P3B-07 build finding) | Hold release (FR-PAY-006) excludes any unit already marked "Already sold in shop"; only unmarked units are restored | 2026-12-16 | DEC-190, CR-020 |
| OQ-043 (part) | Where are product photos stored? | Cloudinary. Host and email service still open | 2026-12-08 | DEC-162 |
| DEC-119 (part) | Approve the photo target (NFR-PERF-003)? | Approved by Abdullah: Cloudinary makes smaller copies per display width, listing photos under 150 KB, lazy loading, reserved space. NFR-PERF-001 and 002 still awaiting Shazan | 2026-12-08 | DEC-163 |
| (new) | Brand colours on the website? | Monochrome base with Luxury Black #141414 and a Champagne #B49C7C accent on black areas only; ivory, bronze and logo golds not used in the UI | 2026-11-30 | DEC-157, CR-010 |
| OQ-012 | Approve the Track my order page? | Track my order page approved | 2026-11-30 | DEC-014, DEC-156 |
| OQ-041 | Back-in-stock alert data fields? | Alert data fields approved as listed (email, product, colour and size, created time, status Active/Due/Sent/Expired/Stopped, sent or closed time) | 2026-11-30 | DEC-156 |
| OQ-042 | Purchases not reported to GA4 and Meta when the customer never returns? | Gap accepted for launch. No server-side tracking | 2026-11-30 | DEC-156 |
| OQ-056 | Colour dots on product cards? | Optional swatch colour per colour; dots only when every colour has one | 2026-11-30 | DEC-155 |
| OQ-053 | Font: paid STK Bureau Sans or a free font? | Geist, self-hosted from Abdullah's file | 2026-11-30 | DEC-141 |
| OQ-057 | Cart as a drawer or a separate page? | Drawer on laptop, separate page on phone and tablet | 2026-11-30 | DEC-142 |
| OQ-048 | How is the Excel sheet loaded, and which columns? | One-time script by the developer, products as Drafts; admin import button only on request. Columns: product name, category, fit, price, colour, size, quantity | 2026-11-30 | DEC-150 |
| (new) | How are shop sales recorded, clashes caught, missing items refunded, stock adjusted, and stock restored? | Record shop sale screen, clash warning, partial or full "Out of stock" cancellation, adjust and receive stock with reasons, automatic rules with "Yes, sellable / No, damaged" | 2026-11-30 | DEC-143 to DEC-149, DEC-151 |
| (new) | How is a parcel returned undelivered recorded? | Cancel after Shipped with a "Returned undelivered" reason; re-delivery keeps it Shipped | 2026-11-30 | DEC-148, CR-009 |
| (DEC-118) | Tech stack | Next.js, PostgreSQL, Prisma | 2026-11-30 | DEC-118 |
| OQ-051 | Lost parcel, or not delivered through the shop's or courier's error | Free re-delivery. Money refund including the delivery fee only if it cannot be re-delivered | 2026-11-27 | DEC-139 (d) |
| (new) | Customer-caused failed delivery (wrong address, unreachable, refused) | Re-deliver for an extra fee, or cancel with store credit minus the original delivery fee and return charge | 2026-11-27 | DEC-138 |
| (new) | Return and delivery details in the Refund Policy draft | Exchange credit excludes the delivery fee; shop-fault refunds include it; declined returns go back at the customer's cost; customers may also bring items to the shop | 2026-11-27 | DEC-139, DEC-136 |
| OQ-001 | Shared stock? | Yes, one shared count. Store Manager updates stock by hand after shop sales | 2026-11-27 | DEC-121 |
| OQ-004 | Exchange window | 7 days from delivery | 2026-11-27 | DEC-122 |
| OQ-006 | Money refunds for shop-fault cases? | Yes for wrong or damaged items. Late-payment case moved to OQ-023 | 2026-11-27 | DEC-123 |
| OQ-007 | Credit code rules | Expire after 3 months, part use allowed, one code per order | 2026-11-27 | DEC-124 |
| OQ-014 | Domain and hosting | Client has none; developer team provides them. Ownership in OQ-049 | 2026-11-27 | DEC-131 |
| OQ-019 | Automatic SKUs? | Yes | 2026-11-27 | DEC-132 |
| OQ-020 | Size chart format | One per category, product can have its own, image upload | 2026-11-27 | DEC-128 |
| OQ-022 | Size lists | Tops XS to 4XL, pants waist numbers (range in OQ-047) | 2026-11-27 | DEC-127 |
| OQ-024 | Customer cancellation option | B: request cancellation, staff approve or decline | 2026-11-27 | DEC-125 |
| OQ-031 | Store Manager cancels paid orders directly? | Yes | 2026-11-27 | DEC-126 |
| OQ-032 | Store Manager approves returns and issues credit codes? | Yes | 2026-11-27 | DEC-126 |
| OQ-036 | Who writes the policy pages? | Developer team sends templates, client fills them in | 2026-11-27 | DEC-129 |
| OQ-047 | Pants waist size range | 28 to 38. Staff switch on what each product comes in | 2026-11-27 | DEC-134 |
| OQ-009 | What do "any other e-commerce services" mean? | Dropped. Only features named in 01 §1 are in scope | 2026-11-24 | DEC-072 |
| OQ-010 | What can each admin role do? | Mostly settled. See the permission matrix in 01 §4. Two parts split off into OQ-031 and OQ-032 | 2026-11-24 | DEC-053 to DEC-070 |
| OQ-011 | Include Meta Pixel at launch? | Yes. Depends on the client's Pixel ID (OQ-034) | 2026-11-24 | DEC-076 |
| OQ-017 | Can Abdullah's partner approve decisions? | Yes, Shazan | 2026-11-24 | DEC-073 |
| OQ-025 | Refund method for a cancelled paid order | Store credit code for the amount paid, as the client requested. Now only for customer-requested cancellations (DEC-135), and asked again in OQ-050 | 2026-11-24 | DEC-052 |
| OQ-026 | Exchanges as a separate record or a single status? | Separate exchange request record | 2026-11-24 | DEC-047 |
| OQ-027 | Research and approve the 10-minute stock reservation | Approved without further research | 2026-11-24 | DEC-044 |
| OQ-030 | How do customers start an exchange? | Phone-in only. Staff create the exchange in the admin with accuracy rules. **Channels changed 2026-11-27 to email, WhatsApp, phone or in the shop (DEC-136, CR-008)** | 2026-11-24 | DEC-074, DEC-136 |
| OQ-037 | Send back-in-stock alerts if a product returns from Draft with stock before they expire? | Yes | 2026-11-24 | DEC-101 |
| OQ-033 | Who can change the "waiting too long" limit? | Owner only. The feature itself was then deferred (CR-001), so this only applies if it comes back | 2026-11-24 | DEC-071 |
| CR-002 | Pre-ticked newsletter box? | No. Withdrawn by Abdullah, replaced by the post-payment bottom sheet | 2026-11-24 | DEC-088, DEC-089 |
| CR-003 | Remove the newsletter checkbox from checkout? | Yes. Sign-up only through the bottom sheet and the email Join line | 2026-11-24 | DEC-090 |
| (new) | Site language | English only. Not a question for the client | 2026-11-24 | DEC-075 |
