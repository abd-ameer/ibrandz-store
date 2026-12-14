# Decision Log

**Last updated:** 2026-12-14 · Entries recorded during the discovery sessions of 2026-11-23, 2026-11-24, 2026-11-26, the client meeting reported on 2026-11-27, the policy template session of 2026-11-27, the design and inventory session of 2026-11-30 (including the brand colour round, DEC-157), the development session of 2026-12-08 (DEC-162, DEC-163), and the P1-01 build review of 2026-12-14 (DEC-164 to DEC-167).

Provenance tags are explained in [README.md](README.md). Pending questions live in [open-questions.md](open-questions.md), not here. Changes to approved requirements are in [change-log.md](change-log.md). Decision IDs are permanent and never reused.

## Register

### Governance and project

| ID | Decision | Status | Provenance | Related |
|---|---|---|---|---|
| DEC-001 | Abdullah is the main approval authority. Client approvals and conflict resolutions come through him. | Approved | [Abdullah] | DEC-073 |
| DEC-004 | Target go-live is around 2026-12-10. | Approved | [Abdullah] | 00 §8 |
| DEC-005 | Developer enters the first batch of products. Client staff add later products through the admin dashboard. | Approved | [Abdullah] | OQ-013, 08 |
| DEC-073 | Shazan, Abdullah's partner, can also approve decisions. | Approved | [Abdullah] | README, OQ-017 |

### Business and market

| ID | Decision | Status | Provenance | Related |
|---|---|---|---|---|
| DEC-002 | Sri Lankan market only, island-wide delivery. | Approved | [Client via Abdullah] | FR-SHP-001 |
| DEC-003 | The website is the only online ordering channel at launch. No social media or WhatsApp ordering. | Approved | [Client via Abdullah] | 00 §2 |
| DEC-075 | The whole site, admin and all emails are in English only. No Sinhala or Tamil. | Approved | [Abdullah] | 01 §1, 09 |

### Scope, roles and platform

| ID | Decision | Status | Provenance | Related |
|---|---|---|---|---|
| DEC-006 | Starter package features are in scope: admin module with Owner and Store Manager roles, order management, inventory management, manual courier handling. | Approved | [Client via Abdullah] | 01 |
| DEC-007 | Customer site is mobile-first and must also work on desktop. Admin dashboard is desktop-first but must be usable on mobile. | Approved | [Abdullah] | 09, FR-ADM-011, FR-CHK-006 |
| DEC-072 | The vague "any other e-commerce services" item is dropped. Only features named in 01 §1 are in scope. | Approved | [Abdullah] | 01 §1, OQ-009 |

### Catalog and inventory

| ID | Decision | Status | Provenance | Related |
|---|---|---|---|---|
| DEC-015 | One price per product. All size and colour variants share it. | Approved | [Client via Abdullah] | FR-CAT-005, FR-RET-004 |
| DEC-016 | Each colour can have its own set of photos. | Approved | [Client via Abdullah] | FR-CAT-008 |
| DEC-017 | Stock is tracked per size and colour combination (for example "Black / M: 4"). | Approved | [Client via Abdullah] | FR-CAT-006, 03, OQ-001 |
| DEC-018 | Sold-out variants stay visible, marked "Sold out", and cannot be added to the cart. | Approved | [Client via Abdullah] | FR-CAT-007, DEC-019 |
| DEC-033 | Launch categories are Shirts, T-shirts and Pants. | Approved | [Abdullah] | FR-CAT-001 |
| DEC-034 | Staff can create and rename categories in the admin. | Approved | [Abdullah] | FR-CAT-002, 01 §4 |
| DEC-035 | The client expects to add other product types later (for example perfumes). Launch supports clothing options (size, colour) only, but the data must be structured so other option types (for example volume) can be added later with development work. | Approved | [Client via Abdullah] need, [Abdullah] option choice | FR-CAT-017 |
| DEC-036 | Product pages show a size chart and a fit (for example Slim or Regular). No fabric or care instructions. | Approved | [Abdullah] | FR-CAT-004, FR-CAT-009, FR-CAT-010 |
| DEC-037 | Filters: size, price range, fit, and an "In stock only" toggle. No colour filter. | Approved | [Abdullah] ("In stock only" was a [Claude rec.] he accepted) | FR-CAT-014 |
| DEC-038 | Sort options: Newest, Price low to high, Price high to low, Best selling. | Approved | [Abdullah] ("Best selling" was a [Claude rec.] he accepted) | FR-CAT-015 |
| DEC-039 | No search bar at launch. The catalog is expected to stay small. | Approved | [Abdullah] | FR-CAT-016 |
| DEC-040 | Staff can save a product as a hidden draft before publishing. | Approved | [Abdullah] | FR-CAT-011 |
| DEC-041 | New Arrivals and seasonal drop pages are a future add-on to be offered separately. Not part of launch and not a launch proposal. | Deferred | [Abdullah] | FR-CAT-003 |
| DEC-042 | The system generates SKUs automatically, since the client has no product codes today. | Approved via DEC-132 | [Abdullah], confirmed by client | FR-CAT-012, OQ-019 |

### Cart and checkout

| ID | Decision | Status | Provenance | Related |
|---|---|---|---|---|
| DEC-077 | The guest cart is saved in the browser for 7 days from the last change. | Approved | [Abdullah], based on [Claude rec.] (he first suggested 2 days) | FR-CHK-001 |
| DEC-078 | No per-item quantity limit. Stock still caps the quantity. | Approved | [Abdullah] | FR-CHK-002 |
| DEC-079 | Email and mobile number are both required at checkout. | Approved | [Abdullah] | FR-CHK-007 |
| DEC-080 | The cart re-checks price, stock and published status when opened. A changed price shows with a "Price updated" note. A sold-out line is greyed out with a Remove button and blocks checkout until removed. | Approved | [Abdullah], based on [Claude rec.] | FR-CHK-004 |
| DEC-081 | Checkout is one page, built mobile-first. | Approved | [Abdullah] | FR-CHK-006 |
| DEC-082 | Address fields: full name, mobile, address line 1, optional line 2, city, and a district dropdown. Each district maps to one of the 2 to 3 delivery fee categories. | Approved | [Abdullah] (district kept after Claude pushed back on dropping it) | FR-SHP-001, FR-CHK-007, FR-CHK-008, OQ-002 |
| DEC-083 | No order note field at checkout. | Approved | [Abdullah] | FR-CHK-013 |
| DEC-084 | No terms tick box. Under the Pay button: "By clicking Pay now, you agree to our Terms and Conditions" with a link. Refund Policy, Privacy Policy and Terms and Conditions are separate pages linked in the footer. Keep checkout minimal. | Approved | [Abdullah] | FR-CHK-011 |
| DEC-085 | The Refund Policy, Privacy Policy and Terms and Conditions pages must be live on the site before applying to PayHere, because PayHere activation is rejected without them. | Approved | [Abdullah], based on PayHere's published requirements | FR-CHK-011, OQ-036, OQ-015 |
| DEC-086 | No minimum order value for now. Ask the client. | Approved (interim) | [Abdullah] | FR-CHK-013, OQ-035 |
| DEC-087 | An unticked newsletter checkbox sits directly under the email field at checkout. | Superseded by DEC-090 | [Abdullah] | FR-CHK-010, CR-003 |
| DEC-088 | After payment is confirmed, a bottom sheet slides up on the confirmation page about 1 to 2 seconds after "Order confirmed": "Be the first to know about new drops and arrivals" with a highlighted "Yes, keep me posted" and a clearly visible "No thanks". One tap subscribes the order's email. The answer is saved with time and source. Not shown to existing subscribers. | Approved | [Abdullah] idea (card after payment, bottom sheet chosen over a pop-up), rules from [Claude rec.] | FR-CHK-015, DEC-020 |
| DEC-089 | The order confirmation email has one small "Join" line only when the customer gave no answer on the bottom sheet and is not already subscribed. Left out after "Yes" or "No thanks". | Approved | [Abdullah], based on [Claude rec.] | FR-CHK-016, FR-ORD-008, DEC-021 |
| DEC-090 | No newsletter checkbox at checkout. Newsletter sign-up for buyers happens only through the post-payment bottom sheet (DEC-088) and the email Join line (DEC-089). | Approved | [Abdullah] (CR-003) | FR-CHK-006, FR-CHK-010, CR-003 |
| DEC-091 | Only the Owner can manage delivery fee categories, the fees and which districts belong to each. | Approved | [Abdullah] | FR-CHK-008, 01 §4 |
| DEC-093 | Checkout detail rules approved: "Delivery calculated at checkout" in the cart; quantity capped at stock with "Only 3 left"; Draft products shown as "No longer available"; quantity lowered when stock drops; measurable mobile rules (44px targets, right keyboards, autofill, inline errors, total on the Pay button); mobile accepts 07 or +94 and is saved as 07; field lengths; no billing address; Terms page links to the Refund Policy; customer confirms a changed total; Pay button locks after one tap; bottom sheet animation. | Approved | [Abdullah], all based on [Claude rec.] | FR-CHK-002 to FR-CHK-008, FR-CHK-011, FR-CHK-012, FR-CHK-015 |
| DEC-094 | The store credit code field is always visible in the order summary, not hidden behind a link. | Approved | [Abdullah] ([Claude rec.] was to hide it behind a link) | FR-CHK-009 |
| DEC-095 | Remembering checkout details in the browser is left out of the launch version and kept on record for later. | Deferred | [Abdullah], based on [Claude rec.] | FR-CHK-014 |
| DEC-152 | Placeholder delivery fees for the build until the courier rate card arrives: Colombo LKR 350; Western Province (Gampaha, Kalutara) LKR 400; rest of the island LKR 450. Seed data in admin Settings, to be replaced before go-live. | Approved (placeholder only) | [Abdullah] asked for placeholders, values from [Claude rec.] | FR-CHK-008, OQ-002 |

### Checkout and payments

| ID | Decision | Status | Provenance | Related |
|---|---|---|---|---|
| DEC-008 | Online payment only. No cash on delivery. | Approved | [Client via Abdullah] | FR-PAY-001 |
| DEC-009 | Payment gateway is PayHere. | Approved | [Abdullah] | FR-PAY-001, OQ-015 |
| DEC-010 | No bank transfer or slip upload at launch. Payment design must allow adding more methods later without reworking checkout. | Approved | [Abdullah] | FR-PAY-002 |
| DEC-011 | Customers can check out as guests. | Approved | [Abdullah] | FR-CHK-001 |
| DEC-012 | Customer accounts are deferred. Nothing in launch may require an account. | Deferred | [Abdullah] | OQ-008 |
| DEC-032 | Build and test against the PayHere sandbox. The live merchant account is a go-live dependency handled on the client side. | Approved | [Abdullah] | FR-PAY-010, OQ-015 |
| DEC-043 | When PayHere reports a failed or cancelled payment, the order is cancelled straight away and its stock released. There is no retry window on the same order. The customer starts a fresh checkout from their restored cart. | Approved | [Abdullah] | FR-PAY-005 |
| DEC-044 | Stock is reserved when the customer is sent to PayHere, for at most 10 minutes. If no result arrives (for example the tab was closed), the order expires and the stock is released. | Approved | [Abdullah] (research step dropped, OQ-027) | FR-PAY-006, FR-CHK-005, OQ-023 |
| DEC-051 | An order becomes Paid only through a verified PayHere server notification (valid signature, matching merchant, order, amount and currency). The return page is never proof of payment. | Approved | [Abdullah], based on [Claude rec.] | FR-PAY-004 |
| DEC-120 | Koko (buy now, pay later) is part of the Starter package. It is not live on 2026-12-10; it is added in a release straight after launch, as soon as Koko's merchant approval comes through. Merchant registration must be started now. Mintpay stays in a higher package. | Approved (feature Deferred to after launch) | [Abdullah] | FR-PAY-011, CR-005, OQ-044 to OQ-046 |

### Orders and shipping

| ID | Decision | Status | Provenance | Related |
|---|---|---|---|---|
| DEC-013 | Order confirmations and updates go by email. No SMS at launch. | Approved | [Abdullah] | FR-ORD-008 |
| DEC-014 | "Track my order" page: guest enters order number plus phone or email and sees status. When staff mark an order Shipped they enter courier name and tracking number, shown with a link to the courier's site. | **Approved 2026-11-30** (OQ-012) | [Abdullah], based on [Claude rec.] | FR-ORD-004, FR-ORD-009, OQ-012 |
| DEC-024 | No free delivery threshold at launch. Ask the client whether they want one. | Approved (interim) | [Abdullah] | FR-SHP-003, OQ-003 |
| DEC-045 | Customer cancellation: three options were open (self-cancel, request cancellation, contact the shop). | Resolved by DEC-125 (request cancellation) | [Abdullah] preference, [Claude rec.] | FR-ORD-006, OQ-024 |
| DEC-046 | Order fulfilment statuses: Paid, Packed, Shipped, Delivered. Cancelled is possible only before Shipped. | Approved. **Cancel after Shipped added for returned undelivered parcels (DEC-148, CR-009)** | [Abdullah] | FR-ORD-003 |
| DEC-049 | Customer emails: order confirmation and shipped (with tracking). No delivered email. | Approved | [Abdullah] | FR-ORD-008 |
| DEC-050 | Keep emails minimal: at most 2 per cancellation (request received, final result) and at most 3 per exchange (request received, item received, final result). Internal steps such as Packed send no email. | Approved | [Abdullah], based on [Claude rec.] | FR-ORD-008, FR-RET-006 |
| DEC-052 | A paid order cancelled before shipping is refunded as a store credit code for the amount paid, not money, even if cancelled shortly after paying. | Approved. **Now applies only when the customer asks to cancel** (DEC-135, CR-007). **Being asked again** in the policy draft (OQ-050); stays the rule until the client answers | [Client via Abdullah] (client request) | FR-ORD-006, FR-CRD-001, FR-PAY-009, OQ-050 |

### Admin and roles

| ID | Decision | Status | Provenance | Related |
|---|---|---|---|---|
| DEC-053 | One Owner account (Mr Rilwan). Any number of Store Manager accounts, one staff member at launch. The Owner creates a Store Manager account when a person joins. No spare accounts are created in advance. | Approved | [Abdullah] | 01 §3 |
| DEC-054 | The Store Manager can create, edit, publish and delete products and categories. | Approved | [Abdullah] | 01 §4 |
| DEC-055 | The Store Manager can set prices on new products and change prices on published products. | Approved | [Abdullah] | 01 §4, DEC-056 |
| DEC-056 | Price change history: every price change records product, old price, new price, who and when, viewable by the Owner. | Approved (DEC-156) | [Abdullah], based on [Claude rec.] | FR-ADM-010 |
| DEC-057 | The Store Manager can approve returns and issue credit codes (through return outcomes). | Approved via DEC-126 | [Abdullah], confirmed by client | 01 §4, OQ-032 |
| DEC-058 | The Store Manager can approve or decline customer cancellation requests. | Approved | [Abdullah] | FR-ORD-006 |
| DEC-059 | Direct cancellation of paid orders by the Store Manager: option (a) allowed, option (b) Owner only. | Resolved by DEC-126: option (a) | [Abdullah] preference, [Claude rec.] | FR-ORD-007, OQ-031 |
| DEC-060 | Only the Owner can void credit codes. | Approved | [Abdullah] | FR-CRD-007 |
| DEC-061 | Only the Owner can record money refunds. | Approved. Whether the Store Manager should also refund is being asked to the client (OQ-052) | [Abdullah] | FR-PAY-009, FR-ORD-007, OQ-052 |
| DEC-062 | Only the Owner sees sales and revenue reports. | Approved | [Abdullah] | FR-ADM-006, FR-ROL-003 |
| DEC-063 | Only the Owner manages staff accounts. | Approved | [Abdullah] | FR-ADM-002, FR-ADM-003 |
| DEC-064 | The Store Manager lands on a work page (to pack, ready to ship, requests, low stock, sold out with customers waiting, recent orders). The Owner lands on a sales page with action cards that open the same work page. | Approved | [Abdullah], based on [Claude rec.] | FR-ADM-005, FR-ADM-006, FR-MKT-005 |
| DEC-065 | Low-stock threshold starts at 3 units, one number for the store, changeable by both roles. | Approved | [Abdullah] | FR-ADM-007 |
| DEC-066 | Paid orders not packed within a time limit are highlighted. The limit starts at 48 hours and can be changed in settings. | Superseded by DEC-071 | [Abdullah], based on [Claude rec.] | FR-ADM-008 |
| DEC-067 | The Owner's sales page shows a weekly "cancellations by staff" summary. | Approved | [Abdullah], based on [Claude rec.] | FR-ADM-009 |
| DEC-068 | Staff accounts are created by email invite. The staff member sets their own password. | Approved | [Abdullah] | FR-ADM-002 |
| DEC-069 | Admin passwords are at least 10 characters. 5 wrong attempts lock the account for 15 minutes. | Approved. (Briefly changed to a 5-minute lockout by DEC-164/CR-014 on 2026-12-14, then reverted to this original 15-minute figure the same day by DEC-167/CR-015. The 10-character minimum and the 5-attempt trigger were never in question.) | [Abdullah] | FR-ADM-001, CR-014, CR-015 |
| DEC-070 | Staff accounts are disabled, never deleted. There is exactly one Owner account, created by the developer, which a Store Manager cannot change. | Approved (DEC-156) | [Abdullah], based on [Claude rec.] | FR-ADM-003, FR-ADM-004 |
| DEC-071 | The "waiting too long" highlight is removed from the launch version and deferred, to be built only if the client asks. If it returns, only the Owner can change the time limit. | Approved (feature Deferred) | [Abdullah] | CR-001, FR-ADM-008, OQ-033 |

### Promotions and marketing

| ID | Decision | Status | Provenance | Related |
|---|---|---|---|---|
| DEC-019 | Back-in-stock alerts by email only at launch. SMS deferred. | Approved | [Abdullah] | 10, FR-CAT-007, FR-MKT-001 |
| DEC-020 | Marketing consent is an opt-in that the customer actively chooses. Nothing is pre-selected. Signing up for an alert or placing an order never subscribes someone to marketing. A pre-ticked box was rejected (CR-002). | Approved | [Abdullah] | FR-CHK-015, FR-CHK-016, FR-MKT-001, DEC-092, DEC-096, OQ-018 |
| DEC-021 | Low-friction sign-up points: (a) one checkbox at checkout, (b) a one-tap Join in the order confirmation email, (c) a footer sign-up offering early access to new collections. | (a) Superseded by DEC-090. (b) Approved via DEC-089. (c) Approved via DEC-092 | [Claude rec.] | FR-CHK-016, 10 |
| DEC-022 | Coupons and discounts are not in the launch version. They come in a release after launch. The client agreed. | Deferred | [Client via Abdullah] | DEC-023, FR-CRD-003 |
| DEC-023 | Every order stores subtotal, discount amount (0 for now), shipping fee and total from day one, so coupons can be added without changing the order model. | Approved (DEC-156) | [Abdullah], based on [Claude rec.] | FR-ORD-002, DEC-022, DEC-027 |
| DEC-029 | GA4 analytics is included. | Approved | [Client via Abdullah] (Starter pitch) | 10 |
| DEC-030 | UTM-tagged links on all social posts are a must-have for source tracking. (The Meta Pixel part of this entry is now covered by DEC-076.) | Approved via DEC-116 (as a handover item) | [Abdullah] idea, [Claude rec.] priority | 10 |
| DEC-076 | The basic Meta Pixel (page views, add to cart, checkout started, purchase) is in the launch version, together with a cookie consent banner that GA4 also respects. Depends on the client sending the Pixel ID (OQ-034). Server-side Conversions API is not included. | Approved | [Abdullah] | 10, OQ-018, OQ-034 |
| DEC-092 | The site footer has a small newsletter sign-up, "Get early access to new collections", for visitors who are not buying today. Details to be specified in 10-marketing-notifications. | Approved | [Abdullah] | DEC-021 (c), 10 |
| DEC-096 | The back-in-stock form asks for an email and has an optional "Also send me new drops and arrivals" box, unticked by default. Ticking it subscribes the email to the newsletter with a consent record. Without the tick, the email gets the alert only. | Approved | [Abdullah], based on [Claude rec.] | FR-MKT-001, DEC-020 |
| DEC-097 | When a sold-out variant comes back in stock, everyone waiting for it gets the alert email at once. Whoever buys first gets it. Each alert is sent once and then closed. | Approved. "At once" timing changed by DEC-102 (CR-004) | [Abdullah], based on [Claude rec.] | FR-MKT-002, CR-004 |
| DEC-098 | A back-in-stock alert stays active for 90 days, then expires silently. Alerts are not sent while the product is in Draft or the variant is switched off. | Approved | [Abdullah], based on [Claude rec.] | FR-MKT-003, OQ-037 |
| DEC-099 | No confirmation email when someone signs up for an alert. Only a message on screen. The alert email has a "Stop these alerts" link. | Approved | [Abdullah], based on [Claude rec.] | FR-MKT-001, FR-MKT-004, DEC-050 |
| DEC-100 | Both roles see how many people are waiting per variant (for example "White / L: 4 waiting") on the work page and the product's stock screen. Nobody can see or export the alert email addresses. | Approved | [Abdullah], based on [Claude rec.] | FR-MKT-005, DEC-064 |
| DEC-101 | If a product returns from Draft, or a variant is switched back on, with stock before its alerts expire, the waiting alerts are sent. | Approved | [Abdullah], based on [Claude rec.] | FR-MKT-003, OQ-037 |
| DEC-102 | Back-in-stock alerts for the same email are grouped: when the first one becomes due, the system waits 45 minutes (flat) and sends one email listing every alert for that email that became due in that time. Changes "sent at once" in DEC-097. | Approved | [Abdullah] chose 45 minutes flat ([Claude rec.] was 15 minutes, then a sliding 15-minute timer capped at 1 hour) | FR-MKT-002, FR-MKT-004, CR-004 |
| DEC-103 | Newsletter sending will be built into the admin, but only in a release after launch. The client is told this clearly. At launch the site only collects the list. | Approved (feature Deferred) | [Abdullah] ([Claude rec.] was export only) | FR-MKT-010, OQ-040 |
| DEC-104 | Channels: discount promotions go only by SMS, after launch. New drops and arrivals stay on email. All other notifications stay on email. SMS needs its own opt-in for the mobile number. | Approved (SMS part Deferred) | [Abdullah] | FR-MKT-011, DEC-022, OQ-038, OQ-039 |
| DEC-105 | Only the Owner can see the subscriber list. Until the built-in sender exists, the Owner can export it as a CSV. | Approved | [Abdullah], based on [Claude rec.] | FR-MKT-009, 01 §4 |
| DEC-106 | The footer sign-up is one email field and a Join button, nothing else. | Approved | [Abdullah] | FR-MKT-007, DEC-092 |
| DEC-107 | No "confirm your sign-up" email for any newsletter sign-up point. | Approved | [Abdullah] (Claude raised it as an option for consent safety) | FR-MKT-006, FR-MKT-007 |
| DEC-108 | Every newsletter has a one-tap unsubscribe link. Someone who unsubscribes is only added back if they sign up again themselves. | Approved | [Abdullah], based on [Claude rec.] | FR-MKT-008 |
| DEC-109 | No hard limit on how often newsletters are sent and no reminder in the system. The client gets written guidance at handover not to overwhelm customers. | Approved | [Abdullah] ([Claude rec.] was a weekly cap, then a "last sent" reminder) | FR-MKT-010, 10 §5 |
| DEC-110 | Back-in-stock detail rules approved: newsletter box always shown on the alert form; no duplicate alerts for the same email and variant; at most 10 sign-ups per hour per device or IP; checkout mobile rules on the form; any stock increase triggers alerts (staff edit, cancelled order, expired PayHere hold); background sending with retry and logging; alert email subject, content and "Shop now" link with colour and size picked; "Stop these alerts" cancels that email's other active alerts and leaves the newsletter alone; no Join line in alert emails; waiting counts include only active alerts. The alert data fields stay open (OQ-041). | Approved | [Abdullah], all based on [Claude rec.] | FR-MKT-001, FR-MKT-002, FR-MKT-004, FR-MKT-005 |
| DEC-111 | Cookie banner: a slim bar at the bottom with Accept and Reject buttons of the same size and weight. No Customise option at launch; it can come later. | Approved | [Abdullah] (he first wanted Reject only inside Customise; Claude pushed back on consent grounds) | FR-MKT-012, DEC-020 |
| DEC-112 | GA4 and the Meta Pixel do not load at all until the visitor taps Accept. Google Consent Mode is not used. | Approved | [Abdullah], based on [Claude rec.] | FR-MKT-013, DEC-076 |
| DEC-113 | The cookie choice is remembered for 6 months. A "Cookie settings" link in the footer lets visitors change it at any time. | Approved | [Abdullah], based on [Claude rec.] | FR-MKT-012 |
| DEC-114 | The purchase event goes to GA4 and Meta once per order, only after the order is Paid, with the "already sent" mark saved on the server. Its value is the cash paid through PayHere, leaving out store credit. | Approved | [Abdullah], based on [Claude rec.] | FR-MKT-015 |
| DEC-115 | Cancelled orders stay counted as sales in GA4 and Meta. Recorded as a known limit of the basic Pixel. Real figures come from the admin reports. | Approved (known limit) | [Abdullah], based on [Claude rec.] | FR-MKT-015 |
| DEC-116 | UTM tagging (DEC-030) is a handover item: the client gets ready-made tagged social links and a short guide. No website work. | Approved | [Abdullah], based on [Claude rec.] | FR-MKT-016, DEC-030 |
| DEC-117 | No age checks or parental consent steps at launch. Under-18 handling (OQ-018) is parked by Abdullah. Sources found on 2026-11-24 disagreed on whether Sri Lanka's PDPA sets an age for consent (one summary said under 16 needs parental consent, another found no such provision). Revisit when the Privacy Policy is written (OQ-036). | Deferred (accepted risk). Policy wording now set by DEC-137 (site intended for adults); still no age check built | [Abdullah] | OQ-018, FR-MKT-006, FR-MKT-012, DEC-137 |
| DEC-118 | Tech stack: **Next.js** for the site and admin, **PostgreSQL** as the database with **Prisma**, and a host that can run scheduled jobs (stock-hold expiry, 45-minute alert grouping). Next.js with MongoDB (Abdullah's first pick on 2026-11-24) is no longer the plan. | **Approved 2026-11-30** ("for now", so development can start). Shazan's comments still welcome; a change would need a change request. Host still open (OQ-043) | [Abdullah], based on [Claude rec.] | NFR-TECH-001, NFR-HOST-001, OQ-043 |
| DEC-119 | Performance targets: Google's "good" Core Web Vitals on home, category and product pages on mobile; cart lines show instantly with the price check usually within 1 second; automatic smaller photo copies under about 150 KB for listings, loaded on scroll. | **Partly approved.** Photo target (NFR-PERF-003) approved 2026-12-08 by DEC-163. Page speed and cart (NFR-PERF-001, NFR-PERF-002) still Proposed, **awaiting Shazan's review** (Abdullah agrees) | [Claude rec.] | NFR-PERF-001 to NFR-PERF-003, NFR-PARK-001, DEC-163 |

### Client answers (meeting reported by Abdullah on 2026-11-27)

| ID | Decision | Status | Provenance | Related |
|---|---|---|---|---|
| DEC-121 | The shop and the website share **one stock count**. When something sells in the shop, the Store Manager updates the stock in the admin by hand. | Approved | [Client via Abdullah] ([Claude rec.] was a separate online stock) | 03, OQ-001 |
| DEC-122 | Exchanges: the customer has **7 days from delivery** to ask. The customer pays the courier to send an item back for a change of mind or wrong size; the shop pays when the shop is at fault. Items must be **unworn, unwashed, with tags still on**. | Approved | [Client via Abdullah], all three as [Claude rec.] | FR-RET-002, OQ-004, OQ-005, OQ-028 |
| DEC-123 | When the shop is at fault (wrong item or damaged item sent), the customer gets a **money refund**, not store credit. | Approved | [Client via Abdullah] | FR-PAY-009, FR-RET-004, OQ-006 |
| DEC-124 | Store credit codes **expire after 3 months**, can be **part used** with the rest kept, and only **one code per order**. | Approved | [Client via Abdullah] (expiry: [Claude rec.] was 6 months) | FR-CRD-003, FR-CRD-004, OQ-007 |
| DEC-125 | Customers **request cancellation** with a button; the Owner or Store Manager approves or declines. No self-cancel. | Approved | [Client via Abdullah], option B as [Claude rec.] | FR-ORD-006, OQ-024 |
| DEC-126 | The Store Manager **can cancel paid orders directly** and **can approve returns and choose the outcome** (which issues credit codes). | Approved | [Client via Abdullah], as [Claude rec.] | 01 §4, FR-ORD-007, OQ-031, OQ-032 |
| DEC-127 | Sizes: tops (shirts and T-shirts) come in **XS, S, M, L, XL, XXL, 3XL, 4XL**. Pants use **waist numbers** (for example 28 to 38). The exact pants range is left to Abdullah to set for the target customers (OQ-047). | Approved (pants range open) | [Client via Abdullah] | FR-CAT-019, OQ-022, OQ-047 |
| DEC-128 | Size charts: **one per category**, with the option to give a product its own, **uploaded as an image**. | Approved | [Client via Abdullah], as [Claude rec.] | FR-CAT-009, OQ-020 |
| DEC-129 | The developer team gives the client **templates** for the Refund Policy, Privacy Policy and Terms and Conditions; the client fills them in and sends them back. | Approved | [Client via Abdullah] | FR-CHK-011, OQ-036 |
| DEC-130 | The client sends the current products and stock as an **Excel sheet**, and the developer team loads it into the system. | Approved (method set by DEC-150) | [Client via Abdullah] | DEC-005, OQ-013, OQ-048, DEC-150 |
| DEC-131 | The client has no domain or hosting. The developer team **provides the domain and hosting**. | Approved (ownership open, OQ-049) | [Client via Abdullah] | NFR-HOST-001, OQ-014, OQ-049 |
| DEC-132 | Product codes (SKUs) are **created automatically** by the system for every size and colour. | Approved (format still Proposed) | [Client via Abdullah] | FR-CAT-012, OQ-019, DEC-042 |
| DEC-133 | Fits: the client will send the full list of fits he uses. Staff can also **add new fit values themselves in the admin**, so the list is no longer fixed by developers. | Approved | [Abdullah] (CR-006) | FR-CAT-010, CR-006, OQ-021 |
| DEC-134 | Pants waist sizes run from **28 to 38**. Staff switch on only the sizes each product comes in. | Approved (every number vs even only, Proposed) | [Abdullah] | FR-CAT-019, OQ-047 |

### Policy template session (2026-11-27)

| ID | Decision | Status | Provenance | Related |
|---|---|---|---|---|
| DEC-135 | The refund for a cancelled paid order depends on who started it. **Customer asked** (the Request cancellation button, or by contacting the shop): store credit code, as in DEC-052. **The shop cancels for its own reason** (item out of stock, price error, significant delivery delay, events outside its control, other shop reasons): **money refund** to the original payment method. | Approved | [Abdullah] | CR-007, FR-ORD-007, FR-PAY-009, FR-CRD-001, DEC-052, DEC-061, DEC-123, OQ-023 |
| DEC-136 | Customers ask for exchanges and returns by **email or WhatsApp**, by **phone**, or by **bringing the item to the shop**. Staff still create the exchange in the admin (FR-RET-003). | Approved (shop visit confirmed 2026-11-27) | [Abdullah] | CR-008, FR-RET-003, DEC-074 |
| DEC-137 | The website is **intended for adults**. The Privacy Policy and Terms say so, using the template wording (under-18s only with a parent or guardian). The website does not focus on younger buyers. No age check is built (DEC-117 unchanged). | Approved | [Abdullah] | DEC-117, OQ-018, 00 (target customers) |
| DEC-138 | **Failed delivery caused by the customer** (wrong or incomplete address, cannot be reached, refuses the parcel without a fault): the shop offers re-delivery, which may cost an extra delivery fee agreed first. If the customer chooses cancellation, or cannot be reached within a reasonable time, the order is cancelled and the customer gets a **store credit code** for the amount paid, minus the original delivery fee and any return charge, with the amounts told to them first. | Approved. How it is recorded on the order: DEC-148 | [Abdullah] (wording drafted by Claude in the Refund Policy §11) | Return & Refund Policy §11, FR-ORD-003, FR-ORD-007 |
| DEC-139 | Returns and delivery detail rules approved from the policy draft: (a) **exchange credit does not include the delivery fee** (FR-CRD-001 value rule); (b) for wrong or damaged items, the **money refund includes the delivery fee** paid for the item; (c) a returned item the shop **declines** (worn, washed, tags off) is sent back to the customer, and **the customer pays** that courier fee, told to them first; (d) a parcel **lost in transit, or not delivered through the shop's or courier's error**, is **re-delivered free**. If it cannot be re-delivered (for example out of stock), the customer gets a money refund including the delivery fee, as for any shop cancellation (DEC-135). | Approved | [Abdullah] ((a) to (c) drafted by Claude; (d) Abdullah chose free re-delivery over a refund choice) | FR-CRD-001, FR-RET-002, FR-RET-004, FR-ORD-007, Return & Refund Policy §3, §6, §8, §11, OQ-051 |

### Design (2026-11-30)

| ID | Decision | Status | Provenance | Related |
|---|---|---|---|---|
| DEC-140 | The reference site (row.representclo.com) is used for **visual direction only**: type, spacing, monochrome palette, product grid, product page and promo layouts, phone and laptop differences. No features are taken from it and nothing belonging to that brand is used. Features stay as planned in modules 01 to 10. | Approved | [Abdullah] | 11-design-system §1.1 |
| DEC-141 | The customer site font is **Geist** (free, SIL Open Font License), self-hosted from the file Abdullah supplied, weights 400, 500, 700. | Approved | [Abdullah] ([Claude rec.] was Inter Tight) | 11 §3.2, §4, OQ-053 |
| DEC-142 | The cart is a **slide-out drawer on laptop** (1024 px and up) and a **separate cart page on phone and tablet**. A `/cart` page exists on all sizes for direct links. | Approved | [Abdullah] ([Claude rec.] was a drawer on all sizes) | 11 §5.6, FR-CHK-001, OQ-057 |
| DEC-153 | The whole design set DES-001 to DES-100 in 11-design-system is approved: tokens, text size floors (14 px sentences, 16 px inputs), 44 px tap targets, breakpoints, motion, Lucide icons, header, home page (no video), category page, product card, product page with phone sticky Add to cart bar and "Added to cart" line, footer, phone menu, checkout (two columns on laptop), photo guide. | Approved | [Abdullah], all based on [Claude rec.] | 11 §13 |
| DEC-154 | The home page headline, photo and announcement bar text are set by the developer at launch and changed on request. No admin editor for them. The wording itself is still to come (OQ-055). | Approved | [Abdullah], based on [Claude rec.] | 11 DES-012, DES-020, OQ-055 |
| DEC-155 | Each colour can have an optional swatch colour. Product cards show colour dots only when every colour of the product has one; otherwise they show "3 colours". Approves the swatch row of FR-CAT-004. | Approved | [Abdullah], based on [Claude rec.] | FR-CAT-004, 11 DES-040, OQ-056 |
| DEC-157 | **I-BRANDZ brand colours (CR-010).** Keep the monochrome base and add the brand as one small accent: all black becomes Luxury Black `#141414`; Champagne `#B49C7C` is the only accent and appears only on black areas (announcement bar text, black-hero eyebrow and rule, a new home brand strip, logo detail on black). Buttons, text on white, photo boxes, links and states stay monochrome. Warm Ivory and Muted Bronze are not used at launch; the logo golds stay inside the logo. The site uses the client's **secondary logo**, which Abdullah may redraw (client OK in OQ-059). | Approved | [Abdullah], based on [Claude rec.] (option a of three: monochrome plus accent, warm ivory, fully gold), after reviewing a reference page | 11 §3.1.1, DES-001, DES-022, DES-101 to DES-103, CR-010, OQ-058, OQ-059 |
| DEC-156 | Development approval round: (a) every rule still marked Proposed in 01, 02, 05, 06, 07, 08 and 10 is approved as written (order number format, order fields, unpaid statuses, courier list, cancellation reasons, Refund due flag, email retry, duplicate PayHere messages, pending and chargeback handling, credit code format, credit held during payment, credit back on cancel, code screen, exchange fallback and decline email, catalog details, server-side permission checks, audit log, admin login and invite timings, Needs attention card, revenue definition, price history, admin on 360 px phones, cookie bar wording and event names); (b) the back-in-stock alert data fields as listed in OQ-041; (c) the GA4 and Meta gap for customers who never return to the site is accepted for launch (OQ-042); (d) an order paid fully with store credit skips PayHere. Not included: FR-PAY-007 late payments (OQ-023 kept open), 09 performance targets (awaiting Shazan), Deferred and post-launch items. | Approved | [Abdullah], all based on [Claude rec.] | FR-PAY-003, FR-PAY-005, FR-PAY-008, FR-ORD-001 to FR-ORD-010, FR-CRD-002, FR-CRD-005 to FR-CRD-007, FR-RET-004, FR-RET-006, FR-ROL-001 to FR-ROL-003, FR-ADM-001 to FR-ADM-011, 02, 10, OQ-041, OQ-042 |
| DEC-158 | **Marketing release split (CR-011).** At launch the site collects: the Notify me form and saved alerts (FR-MKT-001, FR-MKT-017), waiting counts (FR-MKT-005), newsletter sign-ups with consent records (FR-MKT-006, FR-MKT-007, FR-CHK-015, FR-CHK-016). About one week after launch (phase P9): alert sending (FR-MKT-002 to FR-MKT-004), the Owner's subscriber screen, marking unsubscribed and export (FR-MKT-008, FR-MKT-009), cookie bar, GA4 and Meta Pixel (FR-MKT-012 to FR-MKT-015). Admin home pages stay at launch. | Approved | [Abdullah], based on [Claude rec.] | CR-011, 10 §1.1, 01 §1 |
| DEC-159 | **First run of back-in-stock sending.** When sending goes live, every Active alert whose variant is in stock at that moment (product Published, variant switched on) becomes due at once, then the normal 45-minute grouping applies. Alerts keep their 90 days from sign-up. | Approved | [Abdullah], based on [Claude rec.] | FR-MKT-002, FR-MKT-003, CR-011 |
| DEC-160 | ~~**Two separate apps (CR-012).** The customer site and the admin are two separate Next.js apps in one repository (npm workspaces), sharing one package (`packages/core`) that holds all business logic and the database access, and one PostgreSQL database. The admin runs on its own subdomain with its own session cookie. Both deploy together from the same commit.~~ | **Superseded** by DEC-161 (2026-12-05) | [Abdullah] ([Claude rec.] was one app, kept as an option) | NFR-TECH-001, NFR-HOST-001, FR-ADM-001, CR-012, OQ-043 |
| DEC-161 | **Back to one app (CR-013).** The customer site and the admin are one Next.js app; the admin lives at `/admin` on the same site. Business logic stays in one shared folder of server helpers that every page and route uses, and only that folder talks to the database. Supersedes DEC-160. | Approved | [Abdullah] (matches the original [Claude rec.]) | NFR-TECH-001, NFR-HOST-001, FR-ADM-001, CR-012, CR-013, OQ-043 |

### Inventory and orders (2026-11-30)

| ID | Decision | Status | Provenance | Related |
|---|---|---|---|---|
| DEC-143 | Shop sales are recorded on a **Record shop sale** screen: search, colour-by-size grid with stock, tap or type quantities, several items per sale, one Save, undo for the last sale (10 minutes, by the same person or the Owner). Works on laptop and phone. Stock only, no price or customer. No barcodes for now. | Approved | [Abdullah] chose A ([Claude rec.]) | FR-INV-003 |
| DEC-144 | A shop sale that clashes with an unpacked online order or a live PayHere hold shows a warning with "Keep for online order" and "Already sold in shop". The second saves the sale and flags the order "Item missing". Staff can also set the flag by hand. | Approved | [Abdullah], option A ([Claude rec.]) | FR-INV-004 |
| DEC-145 | Missing items get a money refund with reason "Out of stock". No swap step. | Approved. Partial removal added by DEC-151 | [Abdullah] chose A ([Claude rec.] was contact and swap) | FR-INV-005, FR-ORD-007, DEC-135 |
| DEC-146 | Staff adjust stock on each product with a required reason, every change logged. Plus a **Receive stock** screen reusing the shop sale grid for deliveries. The stock history is viewable on its own separate page per product. | Approved | [Abdullah], option B ([Claude rec.]); separate history page by Abdullah | FR-INV-002, FR-INV-006, FR-INV-007 |
| DEC-147 | Stock goes back automatically on cancellations before shipping, never for "Out of stock" cancellations. For returned or undelivered items staff answer **"Yes, sellable"** or **"No, damaged"**. | Approved (wording from Abdullah) | [Abdullah], option A ([Claude rec.]) | FR-INV-008, FR-INV-009 |
| DEC-148 | A parcel returned undelivered can be **cancelled after Shipped**, with reason "Returned undelivered: customer" (credit minus delivery fee and return charge) or "Returned undelivered: courier or shop" (money refund including delivery fee). While a re-delivery is arranged the order stays Shipped and only the tracking number is replaced, with a new Shipped email. | Approved | [Abdullah] chose cancel over a new status ([Claude rec.] was a new status); re-delivery approach from [Claude rec.] | CR-009, FR-ORD-003, FR-ORD-007, DEC-138, DEC-139 |
| DEC-149 | An exchange size swap takes the replacement size off stock automatically. | Approved | [Abdullah], based on [Claude rec.] | FR-INV-010 |
| DEC-150 | The client's Excel sheet is loaded **once** by the developer with a script; products come in as Drafts. An admin import button is an add-on on request, not built, but the import code must allow adding it. Sheet columns: product name, category, fit, price (LKR), colour, size, quantity, one row per colour and size. | Approved | [Abdullah] | FR-INV-011, OQ-048 |
| DEC-151 | When only **some** items in an order are missing, staff remove just those (partial cancellation) and the rest ships. No delivery fee refund. Money first; any part paid with an old credit code goes back to that code. Because PayHere only refunds in full, the cash part is settled on WhatsApp (a "Message on WhatsApp" button with a ready message): the customer chooses instant store credit or money back by bank transfer. One automatic email as a record. Bank details are never stored in the system. Orders with no choice recorded after 3 days get a "No reply, 3 days" tag on the work page. Only for missing items. | Approved | [Abdullah] (partial over whole-order, WhatsApp over email, 3-day tag kept after first dropping it); refund rules from [Claude rec.] | FR-ORD-010, FR-INV-005, DEC-135 |

### Development (2026-12-08)

| ID | Decision | Status | Provenance | Related |
|---|---|---|---|---|
| DEC-162 | **Product photos are stored on Cloudinary.** This covers product and colour photos and size chart images. Settles the photo storage part of OQ-043; the host and email service are still open. | Approved | [Abdullah] | NFR-STOR-001, NFR-TECH-001, NFR-HOST-001, FR-CAT-008, FR-CAT-009, OQ-043 |
| DEC-163 | **Photo target approved (NFR-PERF-003).** Cloudinary makes smaller copies of each upload for the width it is shown at, in the best format and quality the browser supports. Listing photos are under 150 KB; photos below the screen load on scroll; each photo's space is reserved while it loads. Approved by Abdullah without waiting for Shazan's review. NFR-PERF-001 and NFR-PERF-002 stay with Shazan. | Approved | [Abdullah], requirement from [Claude rec.] (DEC-119) | NFR-PERF-003, DEC-119, DEC-162, FR-CAT-008 |

### Development (2026-12-14): P1-01 build review (PR #11, admin login, sessions, lockout)

| ID | Decision | Status | Provenance | Related |
|---|---|---|---|---|
| DEC-164 | **Admin lockout duration changed from 15 minutes to 5 minutes (CR-014).** The 10-character password minimum and the 5-wrong-attempts trigger (DEC-069) are unchanged. | **Reversed the same day by DEC-167 (CR-015)** | [Abdullah] | FR-ADM-001, DEC-069, CR-014 |
| DEC-165 | The admin session also ends when the browser is closed (non-persistent session cookie), in addition to the existing 8-hour inactivity timeout. New rule, not previously specified in FR-ADM-001. | Approved | [Abdullah] | FR-ADM-001 |
| DEC-166 | At login, a password that is under the 10-character minimum (for example on a legacy or pre-P1-04 account) returns the same generic "Email or password is wrong" message as any other wrong credential, rather than a distinct "too short" message. New rule, not previously specified in FR-ADM-001. | Approved | [Abdullah] | FR-ADM-001 |
| DEC-167 | **Admin lockout duration reverted to 15 minutes (CR-015), reversing DEC-164.** DEC-069's original figure stands. Reason: a 5-minute lockout allows about 12 retry cycles an hour instead of 4, judged not worth it for a login with no customer-facing upside. PR #11 was corrected to 15 minutes before it merged. | Approved | [Abdullah] | FR-ADM-001, DEC-069, DEC-164, CR-015 |

### Returns and store credit

| ID | Decision | Status | Provenance | Related |
|---|---|---|---|---|
| DEC-025 | Customers can exchange an item for a different size. | Approved | [Client via Abdullah] | FR-RET-004, OQ-004, OQ-005 |
| DEC-026 | Refunds are given as store credit only (usable only in this store). Applies to change-of-mind returns and customer-requested cancellations. Shop-fault cases (wrong or damaged item, DEC-123) and orders the shop cancels itself (DEC-135) get a money refund. The late-payment case is in OQ-023. | Approved | [Client via Abdullah], confirmed in DEC-052, shop-fault part DEC-123, shop cancellations DEC-135 | FR-CRD-001, DEC-123, DEC-135 |
| DEC-027 | Store credit is issued as a unique credit code emailed to the order's email address and entered at checkout. No account needed. Included in the launch version. | Approved (scope) | [Abdullah] | FR-CRD-001 to FR-CRD-007, FR-CHK-009, OQ-007 |
| DEC-028 | Credit codes expire after 6 months and keep any unused balance for later orders. | Superseded by DEC-124 (client chose 3 months) | [Claude rec.] | FR-CRD-003, FR-CRD-004 |
| DEC-047 | Exchanges are tracked as a separate exchange request linked to the order (Requested, Item received, Replacement shipped or Credit issued, Completed). The order itself stays Delivered. | Approved | [Abdullah], based on [Claude rec.] | FR-RET-001, OQ-026 |
| DEC-048 | After a return there are two outcomes: a size swap for the same product, or store credit for everything else (a different product, or the wanted size sold out). | Approved | [Abdullah] | FR-RET-004 |
| DEC-074 | Customers start exchanges by phone or in the shop only. Staff create the exchange in the admin, always from an existing order, using pick-lists only, with automatic eligibility checks, a confirmation email listing what was recorded, and the staff member's name saved. No customer-facing exchange button at launch. | Approved. **Channels changed by DEC-136 (CR-008)**: email, WhatsApp, phone or in the shop. The admin rules are unchanged | [Abdullah] | FR-RET-003, OQ-030 |

## Notes on key decisions

**DEC-008 (no COD).** Raised as a risk because many Sri Lankan buyers, especially younger ones without cards, expect COD. The client ruled it out on purpose. Recorded as accepted risk.

**DEC-014 (order lookup).** Options considered: (1) no tracking, customers call the shop, (2) manual tracking number on a lookup page, (3) automatic tracking via a courier API such as Koombiyo or Domex. Option 3 belongs to a higher package. Option 2 recommended because it costs staff a few clicks per order and cuts "where's my parcel" calls. On 2026-11-27 Abdullah asked why it was still Proposed: it was never explicitly approved. He kept it open for now. The Return & Refund Policy (§10) and Terms (§6) refer to it, so those sentences need changing if it is dropped.

**DEC-027 (store credit codes).** Options considered: (1) staff deduct credit by hand on the next order, (2) credit tied to the customer's phone number, (3) emailed credit code like a gift card. Abdullah wanted a proper system with no forced accounts, so option 3 was chosen for launch. It reuses the checkout code field that coupons will need later. Estimated to add 1 to 2 days to the build. It also sits close to DEC-022: the code entry field is built now, coupon rules come later.

**DEC-030 and DEC-076 (analytics).** GA4 with UTM links can already separate Instagram, Facebook and Google traffic. The Pixel mainly adds Meta ad optimisation and retargeting. The basic Pixel plus a cookie banner is about half a day. The banner means GA4 will undercount visitors who decline cookies. Meta also does not allow ads aimed at under-13s.

**DEC-035 (other product types).** Options considered: (1) flexible option types per category that staff can set up themselves, (2) clothing-only options at launch with a data model that allows other option types later. Option 2 chosen because only clothing was promised and the deadline is 14 days.

**DEC-039 (no search).** Claude noted that a growing catalog is harder to browse without search. Abdullah decided against it because the catalog is expected to stay small.

**DEC-043 and DEC-044 (payment holds).** First, a 15 to 30 minute retry hold was discussed and rejected. Abdullah chose to cancel failed payments straight away (DEC-043). Then the problem of customers who close the PayHere tab came up: PayHere does not report those, so stock taken off at redirect would stay locked forever without a timeout. Options were (1) reserve stock at redirect with a short timeout, or (2) only deduct stock on success and accept a rare double sale of the last item. Abdullah chose (1) with a 10-minute maximum and later approved it without further research. The two decisions do not conflict: DEC-043 covers results PayHere reports, DEC-044 covers sessions with no result.

**DEC-045 (customer cancellation).** Self-cancel is fastest for customers but can clash with staff packing at the same moment. It also needs a refund rule, since the payment is already taken. "Request cancellation" keeps staff in control and was preferred. All three options stay open for the client.

**DEC-047 and DEC-048 (exchanges).** A single "Exchange in progress" order status was the simpler alternative (about half a day), but it mixes returns into the sales figures, allows only one exchange per order and has nowhere to store the replacement's tracking number. The separate record costs about 1 to 1.5 days. A customer who wants a completely different product goes through store credit, which also handles price differences automatically at checkout.

**DEC-052 (credit for cancellations).** Claude raised that a customer who cancels an hour after paying may be unhappy to get credit instead of money. Abdullah kept the rule because the client asked for it. Claude also raised that store credit is harder to justify when the shop is at fault, so those cases were split off into OQ-006. On 2026-11-27 Abdullah said a full money refund before dispatch may be the better rule, and put the question back to the client as a fill-in in the Refund Policy draft (OQ-050), since it reverses the client's own request.

**DEC-055 (Store Manager prices).** During the same session, prices were first set as Owner only, then changed so the Store Manager can set prices on new products (otherwise they could not create products), and finally so the Store Manager can also change published prices. Nothing had been written to the spec before the final answer, so no change request was needed. DEC-056 (price history) was proposed to balance the extra risk.

**DEC-058 and DEC-059 (staff cancellations).** Approving a customer's cancellation request already cancels a paid order, so allowing one while blocking the other did not hold together. Options: (a) Store Manager can do both, (b) Store Manager approves customer requests only, Owner cancels on their own initiative, (c) Store Manager only flags, Owner decides. (a) recommended because refunds are store credit, the history records who cancelled, and the weekly summary (DEC-067) lets the Owner check. (c) was dropped.

**DEC-068 (email invite).** The alternative was a temporary password the Owner tells the staff member, which is simpler but means the Owner knows the password and it can leak. The invite reuses the order email setup and costs about half a day more.

**DEC-071 (highlight deferred).** This was already approved and written into 08-admin, so it went through change request CR-001. The "To pack" list still sorts oldest first, which covers part of the same need.

**DEC-074 (phone-in exchanges).** Options considered: (1) a customer button with free text, (2) a customer button with no typing (tap the item, reason and size, optional Sinhala and Tamil labels), (3) phone-in only with a guided admin form, (4) both. Abdullah chose (3) because many customers are not comfortable writing in English. The six accuracy rules in FR-RET-003 make up for staff entering the data. Option (2) can be added later at about half a day to a day.

**DEC-075 (English only).** Raised because the reason for DEC-074 (customers not comfortable in English) also affects product pages, checkout and emails. Abdullah confirmed the site is English only. A bilingual site would not fit the 14-day deadline.

**DEC-082 (district dropdown).** Abdullah first wanted to drop the district because fees will only have 2 to 3 categories. Claude pointed out that the system still needs a reliable way to place an address in a category, and a typed city cannot be matched reliably. Letting customers pick the fee category directly risks them choosing the cheaper one. Abdullah kept the district dropdown.

**DEC-084 and DEC-085 (terms and policies).** A terms tick box was considered for the store-credit-only refund rule. Abdullah chose a single line under the Pay button to keep checkout minimal. Separately, PayHere states that partner banks reject activation if the Refund Policy, Privacy Policy and Terms are not displayed, so those pages are a go-live dependency.

**DEC-088, DEC-089 and DEC-090 (newsletter after payment).** Abdullah first wanted a pre-ticked checkout box for more sign-ups with less effort (CR-002). Claude raised the consent risk under Sri Lanka's data protection law, with core rules taking effect on 1 January 2027. Abdullah withdrew it and proposed a Yes / No card after payment instead. A full pop-up was considered and dropped because it would cover the order confirmation and can look like an error on a phone. A bottom sheet keeps the order visible. Tapping "Yes" is an active choice, so it counts as real consent. The email Join line covers customers who leave the page before answering. With both in place, the checkout checkbox was removed (CR-003), making checkout one element lighter.

**DEC-094 (visible credit code field).** Claude recommended hiding the field behind a "Have a store credit code?" link to keep checkout minimal, since most buyers won't have a code. Abdullah chose an always-visible field for simplicity. The small risk is that some shoppers see an empty code box and leave to search for a discount code. That risk is low while there are no coupons.

**DEC-095 (remembering details deferred).** Remembering contact and address details would save repeat buyers some typing, but on a shared or family phone the next person would see the previous buyer's details. The phone's own autofill already helps, so it was left out of launch.

**DEC-096 to DEC-100 (back-in-stock alerts).** Abdullah wanted alerts to help grow the newsletter list, but DEC-020 says an alert alone is not marketing consent. An optional unticked box on the alert form solves both. Sending to everyone at once (rather than only as many people as units restocked) was chosen because it is simpler and most people who get the email won't buy. No confirmation email keeps emails minimal; the worst case of a mistyped address is one restock email, which has a stop link. Staff see only waiting counts, not addresses, because those people agreed to one restock email and nothing else. The counts help decide what to restock first.

**DEC-102 (alert grouping, CR-004).** Abdullah asked whether the email rules could overwhelm customers. The review found order, cancellation and exchange emails fine, but someone waiting on several variants could get several alert emails within minutes during a restock. Claude suggested a 15-minute grouping wait. Abdullah wanted longer because staff take time to enter stock. Claude offered a 15-minute timer that restarts on each change, capped at 1 hour. Abdullah chose a flat 45 minutes. Trade-off: the longer the wait, the more chance the item sells again in the shop or online before the email arrives. This changed the approved "sent at once" rule, so it went through CR-004.

**DEC-103 to DEC-105 (newsletter sending and SMS).** Claude recommended export only, since a built-in sender is several days of work. Abdullah chose a built-in sender, but after launch, and asked for discount promotions to go by SMS. New drops stay on email, so the approved bottom sheet and Join line did not change and no change request was needed. Export at launch was added so the list is usable before the sender exists. Whether the post-launch work is in the Starter price is OQ-040.

**DEC-107 (no confirmation email).** A confirmation email is the safest proof of consent, since anyone can type someone else's address into the footer. Abdullah decided it is unnecessary: it adds an email and many people never click it. Recorded as an accepted risk, limited by the unsubscribe rule and the spam limit.

**DEC-111 (cookie banner).** Abdullah first suggested showing Accept plus a Customise option, with Reject only inside Customise. Claude pushed back: saying yes would take one tap and saying no several, which goes against the active-choice rule used everywhere else in this spec and is the kind of nudge data protection rules look down on (a plain reading, not legal advice). Abdullah chose equal Accept and Reject buttons for launch, with Customise possibly added later.

**DEC-114, DEC-115 and OQ-042 (purchase counting).** Abdullah asked for every way a sale could be counted twice or not at all. Counted twice: refreshing or going back to the confirmation page, opening it again from the email link, two tabs. Fixed by a server-side "already sent" mark per order. Wrong amount: store credit orders, fixed by reporting only the cash paid; cancelled orders, accepted as a known limit. Not counted: rejected cookies and ad blockers (accepted in DEC-076), and customers who pay but never return to the site, plus late payments after the hold. The last two need server-side tracking and are open in OQ-042.

**DEC-118 (tech stack).** Abdullah first picked Next.js with MongoDB (2026-11-24). On 2026-11-27 he asked Claude for a recommendation. Claude suggested keeping Next.js but using PostgreSQL with Prisma, because most of this store is money and stock that have to stay in step: the 10-minute stock hold, part-used credit codes, one shared stock count with the shop, and never marking an order Paid twice. A relational database gives transactions and strict data rules by default; MongoDB can do the same, but more of that safety has to be added by hand. On 2026-11-30 Abdullah approved the PostgreSQL option "for now" so development can start; Shazan's review is still welcome. The host is still open and does not block local development.

**DEC-120 (Koko, CR-005).** The spec had Koko listed as a higher-package feature. Abdullah confirmed it is part of Starter, but not ready for launch day. It goes in straight after launch. Claude raised three open points before it can be built: merchant registration and limits (OQ-044), how store-credit-only refunds work when the customer is paying Koko in instalments (OQ-045), and whether the 10-minute hold fits Koko's checkout (OQ-046).

**DEC-121 (shared stock).** Claude recommended a separate online stock, because a shared count depends on staff updating the admin after every shop sale. Rilwan chose one shared count. The risk is accepted: if a shop sale is not entered in time, an online customer can pay for an item that is already gone. 03-inventory makes the shop-sale update quick (DEC-143) and catches clashes at the counter (DEC-144). DEC-135, DEC-145 and DEC-151 set the refund when an item is gone.

**DEC-133 (editable fits, CR-006).** FR-CAT-010 had said the fit list is fixed and managed by developers at launch. Abdullah wants staff to add fits as the shop needs them, so it went through CR-006. It works like categories: a short list staff can add to.

**DEC-123 (shop-fault refunds).** Answers OQ-006 for wrong and damaged items. The third case in OQ-006, a payment that arrives after the 10-minute hold for an item that has since sold, was not covered in the meeting and stays with OQ-023.

**DEC-135 (shop cancellations, CR-007).** Came up while filling the policy templates. The templates promise a money refund when the seller cancels (out of stock, price error, delay), and the completion guide notes that consumer law is strict when a seller takes payment and cannot supply. The spec had every staff cancellation refunded as store credit. Abdullah decided the shop is liable in these cases, so the refund is money. A customer who asks to cancel, even by contacting staff, still gets store credit. Because only the Owner records money refunds (DEC-061) while the Store Manager can cancel (DEC-126), shop-reason cancellations raise a "Refund due" flag for the Owner (Proposed, FR-ORD-007). Whether the Store Manager should also be able to refund is with the client (OQ-052).

**DEC-136 (exchange channels, CR-008).** Abdullah wants customers to ask for exchanges by email or WhatsApp, since people message more than they call, with phone and shop visits still accepted. The original reason for phone (customers not comfortable writing in English, DEC-074) is still covered by WhatsApp voice notes, phone and visits. The admin form and its accuracy rules do not change. Staff need to watch every channel.

**DEC-137 (adults only).** The first policy draft kept the children wording general (DEC-117), because the overview lists buyers aged about 10 to 40. Abdullah decided the website is for adults and is not aimed at younger buyers, even though the shop sells clothes they wear. The template's adult wording goes back in. Nothing changes in the build: there is still no age check. Claude noted the risk: the policy now says data from under-18s without a parent's consent will be deleted on request, and teens may still buy. The overview's target age range should be updated next time 00 is touched.

**DEC-138 (customer-caused failed delivery).** The spec had no rule for parcels that come back undelivered: FR-ORD-003 did not allow a Shipped order to become Cancelled. The Refund Policy draft proposed re-delivery for a fee, or store credit minus delivery costs, and Abdullah approved it. How it is recorded was settled on 2026-11-30 by DEC-148 and CR-009.

**DEC-139 (return and delivery details).** These were marked `[CONFIRM]` in the first Refund Policy draft and approved one by one on 2026-11-27. FR-CRD-001's value rule was Proposed, not Approved, so approving it needs no change request. For lost parcels, Claude's draft gave the customer a choice of free re-delivery or a money refund; Abdullah chose free re-delivery only, with a money refund only when re-delivery is not possible.

**DEC-140 to DEC-142 (design).** The design module was written from a measured analysis of the reference site on 2026-11-30. Abdullah stressed that the reference is for look only. For the font, the reference uses a paid typeface (STK Bureau Sans); Claude recommended free Inter Tight, Abdullah chose free Geist and supplied the file. For the cart, Claude recommended a drawer on every screen; Abdullah chose a drawer on laptop and a separate page on phones, so phones get an "Added to cart" line under the button instead (DES-053, Proposed).

**DEC-157 (brand colours, CR-010).** Abdullah shared the client's logo colours (two golds, off-white, near-black, charcoal) and a brand palette (Champagne, Luxury Black, White, Warm Ivory, Muted Bronze). DES-001 had said no brand colour in the UI, so this went through CR-010. Contrast checks decided most of it: champagne on white is 2.63:1, Luxury Gold on white 2.21:1 and Bronze on white 4.18:1, all failing small text, while champagne on Luxury Black is 7.01:1. Ivory as a background would have broken the approved grey text (3.68:1) and green "In stock" (3.65:1). Claude also raised that "luxury gold" sits oddly with LKR 1,000 to 5,000 streetwear. Three directions were offered; Abdullah picked the monochrome-plus-accent version after seeing a reference landing page. The client's labels for primary and secondary accent were unclear, but only Black, White and Champagne are used, so it does not matter for the build.

**DEC-143 to DEC-147 (inventory).** Asked one question at a time on 2026-11-30. Abdullah asked for fewer taps than a one-item-at-a-time screen and for quantities above 1, which shaped the shop sale grid. Claude noted that without barcodes about three actions per item is close to the minimum; barcodes were left for later. The clash warning was chosen because the shop sale screen is the best place to catch a double sale before the piece leaves the shop.

**DEC-148 (returned undelivered, CR-009).** Claude recommended a separate "Returned undelivered" status with re-deliver or close. Abdullah chose to cancel instead. Claude then raised that a cancelled order cannot be re-delivered, so the rule became: keep the order Shipped while a re-delivery is arranged, and cancel only if there will be none.

**DEC-151 (partial cancellation).** Claude first proposed whole-order cancellation for missing items as the simpler option. Abdullah wanted partial cancellation. While working out refunds, Claude found that PayHere supports only full refunds and partial refunds must be paid manually (PayHere help page, checked 2026-11-30). Options were: email asking for bank details, a customer choice of credit or bank transfer, or credit only. Abdullah asked whether forcing credit codes to be used in one go would simplify it; Claude explained it would not fix the PayHere limit and would reverse the client's part-use rule (DEC-124). Abdullah then moved the conversation to WhatsApp, since customers prefer it, with one email kept as a record. The 3-day tag was dropped and then restored once Abdullah heard it is worked out when the page loads, with no background job.

**DEC-152 (placeholder delivery fees).** Abdullah wants development to start before the courier rate card arrives. The placeholder values only make the checkout testable and must be replaced before go-live.

**DEC-162 and DEC-163 (Cloudinary and photo sizes).** Phase 1 had planned photos on local disk because OQ-043 was open. On 2026-12-08 Abdullah chose Cloudinary for photo storage while planning parallel development sessions. Claude first suggested keeping resizing out of P1-07 because NFR-PERF-003 was still waiting on Shazan; Abdullah decided to approve it now, since Cloudinary makes the smaller copies with very little extra work and the photo target was never disputed (Abdullah had already agreed with DEC-119). Neither decision changes an Approved requirement, so no change request was needed. Build notes (adapter, what is stored, server-side upload, separate dev and live folders) are in 09 NFR-STOR-001 as technical choices for the developer. Open risk: Cloudinary plan limits and terms must be checked before go-live, as for the host.

**DEC-164 to DEC-167 (P1-01 admin login build review, CR-014, CR-015).** PR #11 implemented FR-ADM-001 (admin login, sessions, lockout) with all 12 admin end-to-end tests and `npm run verify` passing, including a concurrency test for 8 simultaneous wrong-password attempts locking after exactly 5. Three points were checked against the spec during review: (1) the lockout duration was built as 5 minutes rather than the 15 minutes in DEC-069. Abdullah first confirmed 5 minutes as correct (DEC-164, CR-014), then the same day reverted to the original 15 minutes (DEC-167, CR-015) once the brute-force trade-off was weighed against the lack of any real benefit for an internal, staff-only login. The code was corrected to 15 minutes before PR #11 merged, so spec and code match. (2) The session also ends when the browser is closed, on top of the 8-hour inactivity timeout: not in the original FR-ADM-001, recorded as a new decision (DEC-165) rather than a change, since nothing Approved is being altered. (3) A login attempt with a too-short password returns the same generic wrong-credentials message as any other failed login, also a gap-fill rather than a change (DEC-166). Manual check note: no Owner account exists until P1-04, so `createTestStaff()` is used to check login by hand until then.
