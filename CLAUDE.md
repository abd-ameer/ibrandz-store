# I-BRANDZ online store: start here

This file is loaded at the start of every session. It holds the **business context and rules that apply everywhere**, and a **routing table** that says which spec files to read for each kind of task. Do not read the whole spec. Read only the files the routing table names for the task in hand.

Spec files live in `docs/spec/` (a copy of the spec's `product-spec/` folder). The master copy on Abdullah's machine is `/home/abdullah-ameer/Desktop/I-BRANDZ/product-spec/`, kept in step with the Project. Spec version at the time of writing: **Draft v0.27 (2026-11-30)**.

## 1. The business in one paragraph

I-BRANDZ is a small men's clothing shop at No 74 Stace Road, Colombo 14 (owner Mr Rilwan). It sells shirts, T-shirts and pants at LKR 1,000 to 5,000. This project is its first online store: a customer website plus an admin for the Owner and Store Manager. Delivery is island-wide in Sri Lanka only. The site is English only and intended for adults. Go-live target is around **2026-12-10**. Most customers arrive from social media on phones, so the customer site is **mobile-first**; the admin is desktop-first but must work on a 360 px phone.

## 2. Stack and setup

| Part | Choice | Source |
|---|---|---|
| Framework | Next.js (App Router), one app for site and admin | DEC-118 |
| Database | PostgreSQL with Prisma | DEC-118 |
| Font | Geist, self-hosted variable woff2 in `src/app/fonts/` with `OFL.txt`, loaded by `next/font/local` as `--font-sans` | DEC-141 |
| Icons | Lucide (`lucide-react`) | 11 DES-008 |
| Payments | PayHere sandbox in development, keys from environment variables | FR-PAY-010 |
| Host | Not chosen yet. Build so timed jobs are plain routes any scheduler can call | NFR-HOST-001 |
| Dev machine | Ubuntu (Linux). Every command and script must work in bash | Abdullah, 2026-11-30 |

## 3. Rules that apply to every task

**How to use the spec**
- Build only requirements marked **Approved**. Do not build **Deferred**, **Superseded**, **Open** or post-launch items.
- Put requirement IDs (for example `FR-INV-003`) in commit messages, PR titles and test names. Write tests from the acceptance criteria.
- If a rule is missing, unclear or contradicts another file, **stop and report it**. Do not decide business behaviour yourself.
- Do not edit files in `docs/spec/`. They are changed only through the spec process.
- Who may do what is defined **only** in `01-scope-and-roles.md` §4. Check permissions on the server for every action, not just by hiding buttons (FR-ROL-001).

**Business rules that touch many features** (each is defined in full in the file named; these lines are reminders, not the source)

| Rule | Where defined |
|---|---|
| Guest checkout only. No customer accounts. Cart lives in the browser for 7 days | DEC-012, FR-CHK-001 |
| One price per product for all sizes and colours. Prices in whole LKR | FR-CAT-005, FR-CAT-004 |
| Variants are size x colour. Each variant has its own stock and an automatic SKU | FR-CAT-006, FR-CAT-012 |
| **One stock count shared by the shop and the website.** Stock never goes below 0 (conditional update in a transaction) | FR-INV-001 |
| **Every stock change is saved as a movement** with reason, who and when | FR-INV-002 |
| Sold-out variants stay visible, cannot be bought, and offer a back-in-stock email | FR-CAT-007, FR-MKT-001 |
| An order is Paid **only** after a verified PayHere server notification. Never from the return page. Duplicate notifications change nothing | FR-PAY-004, FR-PAY-008 |
| Stock is held for 10 minutes while the customer pays, then released | FR-PAY-006 |
| Cancellation refund depends on the reason (customer asked: store credit; shop reason: money; undelivered: by cause). Stock goes back by reason | FR-ORD-007, FR-INV-008 |
| PayHere refunds only in full. Partial refunds go by bank transfer, arranged on WhatsApp. **Never store bank details** | FR-PAY-009, FR-ORD-010 |
| Store credit codes: 3 months, part use, one per order | FR-CRD-003, FR-CRD-004 |
| Only the Owner records money refunds, voids codes, sees revenue, manages staff, delivery fees and subscribers | 01 §4 |
| Marketing consent is always an active choice. Nothing pre-ticked. GA4 and Meta Pixel load only after cookie Accept | DEC-020, FR-MKT-013 |
| Every admin change to prices, stock, orders, credit, fees, subscribers or staff is logged | FR-ROL-002 |
| No search bar, no colour filter, no coupons, no customer accounts, no COD, no SMS at launch | 01 §1 Not in launch |
| Customer site: no sideways scroll at 360 px, tap targets at least 44 px, form inputs 16 px text | FR-CHK-006, 11 DES-003, DES-005 |
| Look and layout follow `11-design-system.md` only. The reference site is for look only; never copy its features, content or brand | DEC-140 |
| Colours: black is always `#141414`. The only brand colour is Champagne `#B49C7C`, **only on black areas** (announcement bar text, black hero eyebrow and rule, home brand strip). Never on buttons, text on white, photo boxes, links or states. Logo golds stay inside the logo file | DEC-157, 11 §3.1.1 |

**Glossary (short)**

| Term | Meaning |
|---|---|
| Variant | One size and colour of a product, e.g. "Black / M". Holds stock and SKU |
| Hold | Stock set aside for up to 10 minutes while a customer pays on PayHere |
| Shop sale | A sale in the physical shop, recorded in the admin. Changes stock only |
| Item missing | Flag on a paid online order whose piece is no longer there |
| Store credit code | Emailed code like `IBC-7K3M-Q9XP`, used at checkout instead of money |
| Refund due | Flag on an order waiting for the Owner to record a money refund |
| Work page | The Store Manager's home page listing what needs doing |

## 4. Routing table: what to read for each task

Read the **Must read** files (only the sections named, where given). Open **If needed** files only when the task touches that part. Each spec file's header also lists what it depends on.

| Task | Must read | If needed |
|---|---|---|
| Project setup, database, environment, scheduled jobs | `09-non-functional.md` §3 | `05-payments.md` FR-PAY-006, FR-PAY-010 |
| Design tokens, fonts, global layout, header, footer, phone menu | `11-design-system.md` §2, §3 (incl. §3.1.1 brand colours), §5.1, §5.7, §5.8, §6, §11 | `11` §9 accessibility, §10 performance |
| Home page (incl. brand strip DES-022) | `11` §5.2, §3.1.1 | `02` FR-CAT-015 (Newest sort) |
| Category page, filters, sorting, product cards | `02-product-catalog.md` FR-CAT-013 to FR-CAT-019; `11` §5.3, §5.4 | `02` FR-CAT-004 (swatches, DEC-155) |
| Product page, variant picking, size guide, sold out | `02` FR-CAT-004 to FR-CAT-011; `11` §5.5, §6.5, §6.6, §6.9 | `10` FR-MKT-001 (back-in-stock form) |
| Cart (drawer on laptop, page on phone) | `04-cart-checkout.md` §2; `11` §5.6 | `03` FR-INV-001 |
| Checkout page, fields, delivery fee, credit code field | `04` §3; `11` §5.9 | `07` FR-SHP-001, FR-CRD-003 |
| PayHere payment flow, holds, results | `05-payments.md` FR-PAY-001 to FR-PAY-006, FR-PAY-008, FR-PAY-010 | `07` FR-CRD-005 |
| Confirmation page, newsletter bottom sheet, Join link | `04` §4 | `10` FR-MKT-006 to FR-MKT-009 |
| Orders: data, statuses, shipping, tracking, emails | `06-orders.md` FR-ORD-001 to FR-ORD-005, FR-ORD-008 | `08` §4 order actions |
| Track my order page, Request cancellation | `06` FR-ORD-006, FR-ORD-009 | `04` FR-CHK-015 (shared secure token) |
| Staff cancellations, refund reasons, Refund due | `06` FR-ORD-007; `05` FR-PAY-009 | `03` FR-INV-008; `07` FR-CRD-001, FR-CRD-006 |
| Missing items, partial cancellation, WhatsApp refund choice | `06` FR-ORD-010; `03` FR-INV-004, FR-INV-005 | `05` FR-PAY-009 |
| Returned undelivered parcels, re-delivery | `06` FR-ORD-003, FR-ORD-004, FR-ORD-007 | `07` FR-SHP-005; `03` FR-INV-009 |
| Stock: shop sale, receive, adjust, history, low stock | `03-inventory.md` (whole file) | `08` FR-ADM-005, §4 |
| First product import from Excel | `03` FR-INV-011 | `02` FR-CAT-012, FR-CAT-019 |
| Exchanges and returns | `07-shipping-returns.md` Part B | `03` FR-INV-009, FR-INV-010 |
| Store credit codes | `07` Part C | `04` FR-CHK-009; `05` FR-PAY-003 |
| Admin login, staff accounts, invites | `08-admin.md` §1 | `01` §4 |
| Admin home pages, work page, Owner sales page | `08` §2, §3 | `06` FR-ORD-010 (3-day tag); `10` FR-MKT-005 |
| Admin screens in general, permissions | `08` §4; `01-scope-and-roles.md` §4, §5 | the module named in the screen's row |
| Products, categories, fits, size charts in the admin | `02` FR-CAT-002, FR-CAT-004, FR-CAT-008 to FR-CAT-012 | `08` §4 |
| Delivery fee settings | `04` FR-CHK-008 | `01` §4 (Owner only) |
| Back-in-stock alerts, waiting counts | `10-marketing-notifications.md` FR-MKT-001 to FR-MKT-005, FR-MKT-017 | `03` FR-INV-007 (stock increases) |
| Newsletter list, footer sign-up, subscribers export | `10` FR-MKT-006 to FR-MKT-009 | `08` §4 Subscribers |
| Cookie bar, GA4, Meta Pixel, events | `10` FR-MKT-012 to FR-MKT-016 | `11` §6.10 |
| Policy pages (Refund, Privacy, Terms) | `policy-pages-brief.md` (the page text comes from the client's filled Word drafts; use placeholder text until then) | `04` FR-CHK-011; `11` §5.11 |
| Page speed, images | `09` §2 (guidance, awaiting review) | `11` §10 |
| "Why was this decided?" | `decision-log.md`, search for the DEC ID only | `change-log.md` for CR IDs |
| "Is X still open?" | `open-questions.md`, search for the OQ ID only | |

**Do not read** for build work: `HANDOVER.md` (for spec chats), `00-product-overview.md` (older summary, superseded by this file and `01` §1), and anything in `client-handover/` (training notes for the client, not part of the build; do not copy into the repo).

## 5. Not built yet, or still open

| Item | Status | What to do |
|---|---|---|
| Payment that arrives after the 10-minute hold (FR-PAY-007) | Open, OQ-023 | Log it, keep the payment reference, show it on the Owner's Needs attention card. Nothing more |
| Koko (buy now, pay later) | After launch | Do not build. Keep the payment method field (FR-PAY-002) |
| Coupons, newsletter sender, SMS promotions | After launch | Do not build. Keep the discount field at 0 (FR-ORD-002) |
| Real delivery fees | Placeholders seeded (DEC-152) | Use the placeholder values in FR-CHK-008, editable in Settings |
| Fit list | Starts with Slim, Regular | Staff add more in the admin |
| Logo (secondary logo, versions in DES-103), contacts, social links, home page wording, photos | Waiting on the client (OQ-058, OQ-059) | Use clearly marked placeholders: text wordmark "I-BRANDZ" (DES-103); black-hero fallback (11 §7) |
| Store Manager money refunds (OQ-052) | Open | Owner only |
| Security, backups, data retention, browser support | 09 round 2 not written | Follow normal good practice; flag anything that needs a business decision |

## 6. Keeping this file right

When the spec changes, this file is updated with it (same version number). If this file and a spec module disagree, **the module wins**; report the difference.
