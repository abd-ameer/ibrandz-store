# 01. Scope and Roles

| | |
|---|---|
| **Module status** | Approved (all rules, DEC-156). Permission rows for the 2026-11-30 screens added. Open: OQ-052 (Store Manager money refunds, Owner only until answered) |
| **Last updated** | 2026-12-15 (CR-016: products are hidden, never deleted); 2026-12-02 (CR-011: alert sending, subscriber screen and analytics about one week after launch); earlier 2026-11-30 (scope updated for DEC-014, DEC-143 to DEC-151; permission rows added; inline Proposed markers resolved by DEC-156) |
| **Depends on** | [00-product-overview.md](00-product-overview.md) |
| **Used by** | Every module. **The permission matrix in section 4 is the single source of truth for who can do what.** |
| **Decisions** | DEC-006, DEC-053 to DEC-063, DEC-071 to DEC-156, DEC-178 in [decision-log.md](decision-log.md) |

## 1. Launch scope

This table is the authoritative scope. The overview only summarises it. **Only features named in this section are in scope** (DEC-072).

### Must have

| Feature | Status | Ref |
|---|---|---|
| English-only site, admin and emails | Approved | DEC-075 |
| Catalog: staff-editable categories, size x colour variants, photos per colour, optional swatch colour, size chart, fit, drafts | Approved | 02, DEC-155 |
| Category pages with filters (size, price, fit, in stock) and 4 sort options | Approved | FR-CAT-014, FR-CAT-015 |
| Stock per variant, shared with the shop, sold-out variants shown but not buyable | Approved | DEC-017, DEC-018, DEC-121, 03 |
| Record shop sale screen with clash warning against online orders | Approved | DEC-143, DEC-144, FR-INV-003, FR-INV-004 |
| Adjust stock with reasons, Receive stock screen, stock history page | Approved | DEC-146, FR-INV-002, FR-INV-006, FR-INV-007 |
| Automatic stock rules on cancellations, returns and exchange swaps | Approved | DEC-147, DEC-149, FR-INV-008 to FR-INV-010 |
| One-time Excel import of the first products by the developer | Approved | DEC-150, FR-INV-011 |
| Guest cart kept 7 days in the browser, re-checked for price and stock. Drawer on laptop, page on phone | Approved | FR-CHK-001, FR-CHK-004, DEC-142 |
| One-page, mobile-first guest checkout with district dropdown | Approved | FR-CHK-006, FR-CHK-007 |
| PayHere payment, sandbox first, then live | Approved | 05 |
| Refund Policy, Privacy Policy and Terms and Conditions pages, linked in the footer | Approved (required by PayHere) | FR-CHK-011, DEC-085 |
| Order statuses and staff processing (pack, ship, deliver, cancel, including returned undelivered parcels) | Approved | FR-ORD-003, CR-009 |
| Partial cancellation of missing items with WhatsApp refund choice | Approved | DEC-151, FR-ORD-010 |
| Manual courier with tracking number entry and replacement for re-delivery | Approved | FR-SHP-004, FR-ORD-004 |
| Order confirmation and shipped emails | Approved | FR-ORD-008 |
| Size exchanges (requested by email, WhatsApp, phone or in the shop, created by staff) and store credit codes | Approved | 07, DEC-136 |
| Admin with Owner and Store Manager roles | Approved | Section 3, 08 |
| Role-based admin home pages | Approved | FR-ADM-005, FR-ADM-006 |
| Staff accounts by email invite | Approved | FR-ADM-002 |
| GA4 analytics | Approved. About one week after launch (CR-011) | DEC-029, DEC-158 |
| Basic Meta Pixel with cookie consent banner (equal Accept and Reject, nothing loads before Accept, purchase counted once on cash paid) | Approved. About one week after launch (CR-011). Needs the Pixel ID (OQ-034) | DEC-076, FR-MKT-012 to FR-MKT-015, DEC-158 |
| Mobile-first customer site, desktop-first admin usable on mobile | Approved | DEC-007 |
| Customer site look and layout from the design system | Approved | 11, DEC-140, DEC-153 |

### Should have

| Feature | Status | Ref |
|---|---|---|
| Track my order page | Approved | FR-ORD-009, DEC-014 |
| Back-in-stock email alerts, grouped into one email per person within 45 minutes | Approved. Notify me form and waiting counts at launch; sending about one week after launch (CR-011, DEC-159) | FR-MKT-001 to FR-MKT-005, DEC-102 |
| Newsletter bottom sheet on the confirmation page ("Yes, keep me posted" / "No thanks"). The main sign-up point for buyers | Approved | FR-CHK-015, DEC-088 |
| Newsletter "Join" line in the order confirmation email (only when the sheet got no answer) | Approved | FR-CHK-016, DEC-089 |
| Footer newsletter sign-up, "Get early access to new collections": one email field and a Join button | Approved | FR-MKT-007, DEC-092, DEC-106 |
| Email subscriber list with consent history, Owner-only CSV export, Owner can mark an email unsubscribed | Approved. Consent records at launch; subscriber screen, export and marking unsubscribed about one week after launch (CR-011) | FR-MKT-006, FR-MKT-008, FR-MKT-009 |
| UTM tagging on social links: ready-made tagged links and a short guide at handover (no website work) | Approved | FR-MKT-016, DEC-116 |
| Weekly "cancellations by staff" summary for the Owner | Approved | FR-ADM-009 |
| Price change history | Approved | FR-ADM-010, DEC-056 |

### After launch (agreed, not in the launch version)

| Item | Status | Ref |
|---|---|---|
| Built-in newsletter sender in the admin (email, new drops and arrivals) | Deferred to a release after launch. Pricing open | FR-MKT-010, DEC-103, OQ-040 |
| Discount promotions by SMS, with their own opt-in | Deferred to a release after launch, together with coupons. Pricing open | FR-MKT-011, DEC-104, OQ-040 |
| Coupons and discounts | Deferred to a release after launch | DEC-022 |
| Koko (buy now, pay later) as a second payment method. Part of Starter. Merchant registration starts now | Approved, added in a release straight after launch, as soon as possible | FR-PAY-011, DEC-120, CR-005 |
| About one week after launch (phase P9): back-in-stock sending, subscriber screen and export, cookie bar, GA4, Meta Pixel. The sign-up points stay at launch | Approved, release split by CR-011 | CR-011, DEC-158, DEC-159 |

### Not in launch

| Item | Status | Ref |
|---|---|---|
| Customer accounts | Deferred | DEC-012 |
| SMS notifications (order updates, back-in-stock) | Deferred. Order and alert messages stay on email | DEC-013, DEC-019, DEC-104 |
| New Arrivals / seasonal collections | Future add-on, offered separately | DEC-041 |
| Non-clothing product types | Future development | DEC-035 |
| Search bar | Not included | DEC-039 |
| Barcode labels and scanning | Not included, can be offered on request | DEC-143 |
| Admin "Import from Excel" button | Add-on on request only | DEC-150 |
| Swapping a missing item for another size on the same order | Not included | DEC-145 |
| Admin editor for home page text | Not included. Developer changes it on request | DEC-154 |
| "Waiting too long" highlight on unpacked orders | Deferred, only if the client asks | CR-001, DEC-071 |
| Customer-facing exchange request button | Not at launch, can be added later | DEC-074 |
| Order note at checkout | Not included | DEC-083 |
| Terms tick box at checkout | Not included | DEC-084 |
| Newsletter checkbox at checkout (ticked or unticked) | Removed | CR-002, CR-003, DEC-090 |
| Full-screen newsletter pop-up | Not included (bottom sheet chosen instead) | DEC-088 |
| "Confirm your sign-up" email for newsletter sign-ups | Not included | DEC-107 |
| Newsletter frequency limit or "last sent" reminder | Not included. Written guidance at handover | DEC-109 |
| Remembering checkout details in the browser | Deferred | FR-CHK-014, DEC-095 |
| Billing address at checkout | Not included | DEC-093 |
| Per-item quantity limit | Not included | DEC-078 |
| Minimum order value | None for now, client to confirm | DEC-086, OQ-035 |
| Sinhala or Tamil language versions | Not included | DEC-075 |
| Meta Conversions API (server-side tracking) | Not included. Gap accepted for launch | DEC-076, DEC-156 (OQ-042) |
| "Customise" option on the cookie banner | Not at launch, can be added later | DEC-111 |
| Google Consent Mode | Not included | DEC-112 |
| Cash on delivery | Excluded by the client | DEC-008 |
| Bank transfer / slip upload as a customer payment method | Not at launch (bank transfer is only used by the shop for partial refunds, DEC-151) | DEC-010 |
| Courier API integration, Mintpay | Higher package (Koko moved to After launch by CR-005) | 00 §7, CR-005 |
| Social media or WhatsApp ordering | Not included (WhatsApp is only used by staff for refunds and exchanges) | DEC-003 |
| Any unnamed "other e-commerce services" | Dropped | DEC-072 |

## 2. Actors

| Actor | Who | What they do |
|---|---|---|
| Guest customer | Anyone visiting the site | Browses, buys, tracks orders, asks for cancellations, asks for exchanges by email, WhatsApp, phone or in the shop, signs up for alerts and the newsletter |
| Owner | Mr Rilwan | Runs the admin with full rights, sees sales, manages staff, delivery fee settings and the subscriber list, records money refunds |
| Store Manager | Shop staff (one person at launch) | Day-to-day work: products, prices, stock, shop sales, orders, requests, recording exchanges, missing items |
| System | Scheduled jobs and automatic rules | Releases expired reservations, sends emails, groups and sends back-in-stock alerts, creates credit codes, applies automatic stock rules |
| PayHere | Payment gateway | Takes payments, sends payment notifications |
| Courier | Client's delivery partner | Outside the system. Staff book it by hand |
| Developer | Abdullah and Shazan | Initial setup, first product import, creates the Owner account, last-resort account recovery, changes home page text on request |

## 3. Admin roles

| Role | How many | Created by | Status |
|---|---|---|---|
| Owner | Exactly one | The developer at launch | Approved (DEC-053) |
| Store Manager | Any number. One at launch | The Owner, when a person joins (no spare accounts created in advance) | Approved (DEC-053) |

## 4. Permission matrix

**Yes** = allowed · **No** = not allowed · **Open** = waiting for a decision.

| Area | Action | Owner | Store Manager | Status | Ref |
|---|---|---|---|---|---|
| Products | Create, edit, publish, hide (move to Draft) products. Products are never deleted at launch (CR-016) | Yes | Yes | Approved | DEC-054, DEC-178 |
| Products | Create and rename categories | Yes | Yes | Approved | DEC-034, DEC-054 |
| Products | Add fit values | Yes | Yes | Approved | DEC-133, CR-006, DEC-156 |
| Prices | Set prices on new products and change prices on published products | Yes | Yes | Approved | DEC-055 |
| Prices | View price change history | Yes | No | Approved | FR-ADM-010, DEC-156 |
| Stock | Record shop sales, undo own last sale within 10 minutes | Yes (can undo anyone's) | Yes (own sale only) | Approved | DEC-143, FR-INV-003 |
| Stock | Receive stock, adjust stock with a reason | Yes | Yes | Approved | DEC-146 |
| Stock | View stock history | Yes | Yes | Approved | DEC-146, FR-INV-002 |
| Stock | Change the low-stock threshold | Yes | Yes | Approved | DEC-065 |
| Stock | See back-in-stock waiting counts per variant (never the email addresses) | Yes | Yes | Approved | DEC-100, FR-MKT-005 |
| Delivery | Manage delivery fee categories, fees and district mapping | Yes | No | Approved | DEC-091 |
| Orders | View orders, mark Packed, Shipped, Delivered, replace tracking for re-delivery | Yes | Yes | Approved | DEC-064, DEC-148 |
| Orders | Approve or decline customer cancellation requests | Yes | Yes | Approved | DEC-058 |
| Orders | Cancel a paid order directly (for example after a phone call), or a Shipped order as "Returned undelivered". A reason is required | Yes | Yes | Approved | DEC-126, DEC-148 |
| Orders | Set "Item missing", remove a missing item, message the customer on WhatsApp, record the customer's refund choice | Yes | Yes | Approved | DEC-144, DEC-151 |
| Orders | Edit the courier list | Yes | Yes | Approved | FR-ORD-004, DEC-156 |
| Orders | Handle "Needs attention" items (Refund due, late payments, amount mismatches, chargebacks) | Yes | No | Approved | FR-ADM-006, DEC-156 |
| Exchanges | Create an exchange request from a customer's email, WhatsApp, phone call or shop visit | Yes | Yes | Approved | DEC-074, DEC-136 |
| Exchanges | Approve returns and choose the outcome (swap or credit) | Yes | Yes | Approved | DEC-126 |
| Credit | Issue credit codes (through a return outcome or a refund choice) | Yes | Yes | Approved | DEC-126, DEC-151 |
| Credit | Void a credit code | Yes | No | Approved | DEC-060 |
| Money | Make and record a money refund (PayHere full refund or bank transfer) | Yes | No (Open: OQ-052) | Approved | DEC-061, DEC-123, DEC-151 |
| Newsletter | See the subscriber list and export it as CSV | Yes | No | Approved | DEC-105, FR-MKT-009 |
| Newsletter | Mark an email as unsubscribed | Yes | No | Approved | FR-MKT-008, DEC-156 |
| Newsletter | Send newsletters (after launch) | To be decided with FR-MKT-010 | To be decided with FR-MKT-010 | Deferred | DEC-103 |
| Reports | Sales and revenue figures, weekly cancellations by staff | Yes | No | Approved | DEC-062, DEC-067 |
| Staff | Add, disable, re-enable staff, send password resets | Yes | No | Approved | DEC-063 |

## 5. Rules for permissions

- **FR-ROL-001 (Approved, DEC-156):** permissions are checked on the server for every action. Hiding a button is not enough.
  - Acceptance: given a Store Manager sends a request to void a credit code directly (bypassing the screen), the system refuses it and logs the attempt.
- **FR-ROL-002 (Approved, DEC-156):** every admin action that changes a price, stock, an order status, an exchange, a credit code, a delivery fee setting, a subscriber's status or a staff account, and every subscriber export, records who did it and when.
- **FR-ROL-003 (Approved):** a Store Manager never sees revenue figures anywhere in the admin, including their home page and order lists. Order totals on single orders are shown, since staff need them to pack and check orders (approved by DEC-156).
