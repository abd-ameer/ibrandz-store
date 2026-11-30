# 06. Orders

| | |
|---|---|
| **Module status** | Draft. **All rules Approved** (Proposed rules approved 2026-11-30, DEC-156; Track my order approved, DEC-014). No blocking questions |
| **Last updated** | 2026-11-30 (CR-009: returned undelivered parcels, stock on cancellation) |
| **Depends on** | [05-payments.md](05-payments.md), [07-shipping-returns.md](07-shipping-returns.md), [03-inventory.md](03-inventory.md) (stock effects), [01-scope-and-roles.md](01-scope-and-roles.md) (permissions), [04-cart-checkout.md](04-cart-checkout.md) (newsletter sign-up points) |
| **Used by** | 08-admin (order management), 10-marketing-notifications |
| **Decisions** | DEC-013, DEC-014, DEC-023, DEC-045, DEC-046, DEC-049, DEC-050, DEC-052, DEC-058, DEC-088 to DEC-090, DEC-135, DEC-138, DEC-139, DEC-145, DEC-147, DEC-148, DEC-151 in [decision-log.md](decision-log.md) DEC-156 |

## 1. What this module covers

What an order contains, its statuses, cancellations, the emails customers get, and the guest "Track my order" page. Exchanges and store credit are in 07-shipping-returns. Stock effects are in 03-inventory. Who may do each staff action is in the permission matrix (01 §4).

## 2. Requirements

---

### FR-ORD-001: Order number
**Status:** Approved (DEC-156)

Each order gets a number like `IB-100001`, increasing by one. It is shown on every page and email about the order. It is not secret, so lookups also need the customer's email or phone (FR-ORD-009).

---

### FR-ORD-002: What an order stores
**Status:** Approved (DEC-156) · **Source:** DEC-023, DEC-088, DEC-089, DEC-090

| Group | Fields |
|---|---|
| Customer | Name, email, mobile number, delivery address (fields in FR-SHP-001) |
| Newsletter answer | Yes / No / no answer, where it came from (post-payment sheet or email Join link) and when (FR-CHK-015, FR-CHK-016) |
| Line items | Product name, SKU, size, colour, unit price **at the time of order**, quantity, line total |
| Money | Subtotal, discount amount (0 at launch), store credit applied, delivery fee, total paid |
| Payment | Method, PayHere payment reference, time paid |
| Fulfilment | Status, courier name, tracking number (and earlier tracking numbers after a re-delivery), time of each status change and who changed it |
| Flags | "Item missing" (FR-INV-004), "Refund due" (FR-ORD-007, FR-ORD-010), "Waiting for customer's refund choice" (FR-ORD-010) |
| Removed lines | For each line removed as out of stock: quantity removed, amount, time, staff name (FR-ORD-010). The original line is never deleted |

Rules:
- Line items keep their own copy of name, price, size and colour, so later product edits do not change old orders.
- Discount amount exists from day one so coupons can be added later (DEC-022).

---

### FR-ORD-003: Order statuses
**Status:** Approved (cancel after Shipped added by CR-009; payment statuses approved by DEC-156) · **Source:** DEC-046, DEC-148, FR-PAY-005

```text
Awaiting payment ──► Paid ──► Packed ──► Shipped ──► Delivered
      │               │         │          │
      ├──► Payment failed       │          │ (Returned undelivered only)
      └──► Expired    └──► Cancelled ◄─────┘
                               ▲
                    Packed ────┘
```

| Status | Meaning | Set by | Status of this row |
|---|---|---|---|
| Awaiting payment | Sent to PayHere, no result yet | System | Approved |
| Payment failed | PayHere reported failed or cancelled | System | Approved |
| Expired | No result within 10 minutes | System | Approved |
| Paid | Payment confirmed | System | Approved |
| Packed | Staff have packed it | Staff | Approved |
| Shipped | Handed to courier, tracking entered | Staff | Approved |
| Delivered | Customer received it | Staff | Approved |
| Cancelled | Cancelled before shipping, or after shipping when the parcel came back undelivered and will not be sent again | Staff (or customer request, see FR-ORD-006) | Approved (CR-009) |

Rules:
- Cancelled is possible from **Paid** or **Packed** for any staff reason (FR-ORD-007).
- From **Shipped**, Cancelled is possible **only** with a "Returned undelivered" reason (FR-ORD-007, DEC-148). No other cancellation is allowed after Shipped. A problem with a delivered order goes through exchanges (07).
- **Re-delivery (DEC-148):** when a parcel comes back undelivered and the shop arranges to send it again, the order **stays Shipped**. Staff replace the courier and tracking number. The old tracking number is kept in the order history. No stock change and no refund.
- Staff move orders forward one step at a time. The only backward move allowed is Packed to Paid, for mistakes.
- Exchanges do **not** change the order's status. The order stays Delivered and the exchange has its own record (FR-RET-001).

Acceptance criteria:
- Given an order is Shipped, the admin's Cancel action offers only the two "Returned undelivered" reasons.
- Given an order is Delivered, the admin shows no Cancel action.
- Given staff replace the tracking number on a Shipped order, the order stays Shipped and the history shows both tracking numbers with the time and staff name.
- Given a staff member marks an order Packed, the status, time and staff name are saved in its history.

---

### FR-ORD-004: Marking an order Shipped
**Status:** Approved (DEC-156) · **Source:** DEC-014

- To mark an order Shipped, staff must enter the courier name and the tracking number. The system will not save Shipped without them.
- Courier name is picked from a short list that staff can edit, each with an optional tracking page link.
- The courier and tracking number can be replaced while the order is Shipped, for re-delivery (FR-ORD-003). The customer gets a new "Shipped" email with the new tracking number (approved 2026-11-30).

---

### FR-ORD-005: Marking an order Delivered
**Status:** Approved (DEC-156)

There is no courier integration, so staff mark orders Delivered by hand, after checking with the courier. The delivery date is what the return window counts from (OQ-004).

---

### FR-ORD-006: Customer cancellation
**Status:** Approved: option B (DEC-125) · **Source:** DEC-045, DEC-052, DEC-058, DEC-125

The client chose **B, request cancellation** (DEC-125). There is no self-cancel. Options A and C are kept below for the record only.

| Option | How it works | Trade-off |
|---|---|---|
| A. Self-cancel | Customer taps Cancel and the order cancels straight away | Fastest for the customer. Risk of cancelling while staff are packing |
| **B. Request cancellation (preferred)** | Customer taps "Request cancellation", staff approve or decline in the admin | Staff stay in control, no race with packing |
| C. Contact the shop | No button, customer calls or messages | Simplest to build, more work for staff |

Rules:
- Only allowed while the order is Paid or Packed.
- The button is reached from the Track my order page or a secure link in the confirmation email (FR-ORD-009).
- On cancellation the stock goes back automatically (FR-INV-008). Any store credit used is restored to its code (FR-CRD-006).
- **The refund is a store credit code for the amount paid, not money (DEC-052).** This applies to every cancellation the customer asks for. Cancellations the shop starts itself get a money refund instead (FR-ORD-007, DEC-135). The cancellation page must say this clearly before the customer confirms.
- For B: both the Owner and the Store Manager can approve or decline requests (DEC-058). If staff mark the order Shipped before handling the request, the request is declined automatically and the customer gets the "couldn't cancel" email.

---

### FR-ORD-007: Staff cancellation
**Status:** Approved (refund split by CR-007, returned undelivered added by CR-009, sub-rules approved by DEC-156) · **Source:** DEC-126, DEC-135, DEC-138, DEC-139, DEC-145, DEC-148, CR-007, CR-009

Staff can cancel an order that is Paid or Packed, and a Shipped order only for "Returned undelivered" (FR-ORD-003). **Both the Owner and the Store Manager can do this** (DEC-126). A reason is required, and the reason decides the refund and the stock effect:

| Reason type | Reasons | Allowed from | Refund | Stock (03) | Source |
|---|---|---|---|---|---|
| **Customer asked** | Customer asked (phone, email, WhatsApp or in the shop) | Paid, Packed | **Store credit code** for the amount paid, same as FR-ORD-006 | Back automatically | DEC-052 |
| **Shop's own reason** | Out of stock, price error, delivery delay, events outside our control, other shop reason | Paid, Packed | **Money refund** to the original payment method | Back automatically, **except "Out of stock": no change** | DEC-135, DEC-145, DEC-147 |
| **Returned undelivered: customer** | Wrong or incomplete address, could not be reached, refused without a fault | Shipped | **Store credit code** for the amount paid **minus** the original delivery fee and any return charge. The amounts are told to the customer first | Staff answer "Yes, sellable / No, damaged" (FR-INV-009) | DEC-138, DEC-148 |
| **Returned undelivered: courier or shop** | Lost in transit, courier error, shop error, and re-delivery is not possible | Shipped | **Money refund** including the delivery fee | Staff answer "Yes, sellable / No, damaged" (FR-INV-009). For a lost parcel: no piece comes back, so no question and no stock change | DEC-139, DEC-148 |

Rules:
- Any store credit the customer used on the order is restored to its code (FR-CRD-006), whatever the reason.
- For a money refund, no credit code is created. Only the Owner can make and record money refunds (FR-PAY-009, DEC-061).
- When a money-refund cancellation is saved, the order gets a **"Refund due"** flag shown on the Owner's Needs attention card (FR-ADM-006), until the Owner records the refund. This matters when a Store Manager does the cancelling.
- If part of the order was paid with store credit, only the part paid through PayHere is refunded as money. The credit part goes back to its code (FR-CRD-006).
- (Approved 2026-11-30) For "Returned undelivered: customer", staff enter the return charge (LKR, 0 or more) when cancelling. The credit code value is the amount paid minus the delivery fee minus the return charge, never below 0.
- Every staff cancellation shows in the Owner's weekly summary with its reason (FR-ADM-009), so the Owner can spot shop problems recorded as "Customer asked".

Acceptance criteria:
- Given staff cancel a Paid order with reason "Customer asked", the customer receives a store credit code for the amount paid and the order has no Refund due flag.
- Given a Store Manager cancels a Paid order with reason "Out of stock", no credit code is created, stock does not change, the order shows "Refund due" on the Owner's Needs attention card, and the flag clears when the Owner records the refund.
- Given an order of LKR 4,000 paid with LKR 1,500 store credit and LKR 2,500 through PayHere is cancelled for a shop reason, the credit code gets LKR 1,500 back and the Refund due amount is LKR 2,500.
- Given a Shipped order of LKR 3,000 including a LKR 400 delivery fee comes back because the customer could not be reached, and staff cancel with "Returned undelivered: customer" and a return charge of LKR 200, the customer gets a credit code of LKR 2,400.
- Given a Shipped order is cancelled with "Returned undelivered: courier or shop", the order shows Refund due for the full amount paid through PayHere, including the delivery fee.

---

### FR-ORD-008: Customer emails
**Status:** Approved · **Source:** DEC-013, DEC-049, DEC-050, DEC-089, DEC-135

Only send an email when the customer needs to act or would want to know.

| Event | Email | Status |
|---|---|---|
| Order Paid | Order confirmation: items, totals, delivery address, order number, Track my order link. Plus one small newsletter "Join" line **only** under the conditions in FR-CHK-016 | Approved |
| Order Shipped | Shipped: courier name, tracking number, tracking link | Approved |
| Tracking number replaced for re-delivery | Shipped email again with the new tracking number | Approved |
| Order Delivered | **No email** | Approved |
| Order Packed | **No email** (visible on Track my order) | Approved |
| Cancellation requested | "Request received" | Approved |
| Cancellation result | One email: either "Cancelled" with the store credit code, or "Couldn't cancel, already shipped" | Approved |
| Cancelled by the shop (FR-ORD-007, shop reason, or returned undelivered: courier or shop) | One email: "Your order was cancelled", with the reason and a note that the money will be refunded to the card or account used | Approved |
| Cancelled as returned undelivered: customer | One email: "Your order was cancelled", with the credit code and how its value was worked out | Approved |
| Item removed as out of stock (FR-ORD-010) | One email: "An item in your order is out of stock": what was removed, the refund amount, that the rest is still on its way, and that the shop will message them on WhatsApp to arrange the refund | Approved |
| Store credit chosen after a removal | The usual credit code email (07, FR-CRD) | Approved |
| Exchange emails | See FR-RET-006 | Approved |

Rules:
- At most 2 emails per cancellation.
- Only the order confirmation can carry a newsletter prompt. No other order email has one (FR-CHK-016).
- If an email fails to send, the order is not affected. The system retries and logs the failure for staff.

Acceptance criteria:
- Given an order goes Paid, then Packed, then Shipped, then Delivered, the customer receives exactly 2 emails: confirmation and shipped.

---

### FR-ORD-009: Track my order page
**Status:** Approved (2026-11-30, OQ-012 answered) · **Source:** DEC-014, DEC-156

- A guest enters the order number plus the email **or** mobile number used at checkout.
- If both match, the page shows: status, status dates, items, delivery address (partly hidden), courier name and tracking number with a link to the courier's site.
- If they do not match, the page shows one general "We couldn't find that order" message. It does not reveal whether the order number exists.
- Emails include a secure one-click link to this page (a long random token), so the customer does not need to type anything. The same token type secures the newsletter "Yes" and "Join" actions (FR-CHK-015, FR-CHK-016).
- Limit of 10 failed lookups per hour per device/IP.

Acceptance criteria:
- Given order IB-100001 placed with 0771234567, when the guest enters IB-100001 and 0771234567, they see the order.
- Given the wrong phone number, they see the general "not found" message.

---

### FR-ORD-010: Removing a missing item (partial cancellation)
**Status:** Approved (DEC-151, sub-rules approved by DEC-156) · **Source:** DEC-151, DEC-135, DEC-145

Used when **some** items in a Paid or Packed order cannot be supplied (FR-INV-004, FR-INV-005). If every item is missing, cancel the whole order instead (FR-ORD-007, reason "Out of stock").

**Why the refund is not done through PayHere:** PayHere only supports full refunds; a partial refund has to be paid to the customer by hand (PayHere help page "Refund Process", checked 2026-11-30). A full refund is not possible here because the rest of the order still ships.

Flow:
1. On the order, staff tap **Remove missing item**, choose the line and the quantity missing (for example 1 of 2), and save. The reason is always "Out of stock".
2. The system:
   - keeps the order at Paid or Packed, so the rest is packed and shipped as normal;
   - marks the line "Removed: out of stock (1)" and shows the original total, the removed amount and the new total;
   - does **not** change stock (FR-INV-008);
   - works out the refund (rules below), puts any part paid by an old credit code straight back on that code, and sets **"Waiting for customer's refund choice"** for the cash part;
   - sends the "An item in your order is out of stock" email (FR-ORD-008).
3. The order shows a **Message on WhatsApp** button. It opens WhatsApp (app or web) to the customer's mobile number (07X... turned into +947X...) with a ready-written message that staff can edit before sending: the item, the refund amount, and a choice of **instant store credit** or **money back by bank transfer**.
4. The customer replies on WhatsApp. Staff record the answer on the order:
   - **Store credit:** a new credit code for the cash amount is created and emailed straight away (normal credit code rules, DEC-124). Done.
   - **Bank transfer:** the order gets **"Refund due: LKR X, bank transfer"** on the Owner's page. The Owner makes the transfer outside the system and records the transfer reference, which clears the flag.
5. The remaining items ship. The Shipped email lists only what is in the parcel.

Refund rules:
- Refund amount = unit price at the time of order x quantity removed.
- **No delivery fee is refunded**, since the parcel still goes out (DEC-151).
- **Money first:** the cash part is at most what the customer paid through PayHere (minus anything already refunded). Anything above that goes back to the credit code used on the order (FR-CRD-006).
- **Bank details are never entered into or stored in the system.** They stay in WhatsApp. Only the transfer reference and date are recorded.
- Both the Owner and the Store Manager can remove a missing item and record the customer's choice. Only the Owner records a bank transfer refund (DEC-061, OQ-052).

Rules on scope:
- Only for missing items. A customer who asks to cancel still cancels the whole order (FR-ORD-006).
- A removed item cannot be exchanged later.
- Sales reports count only what was kept. The GA4 and Meta purchase value is not corrected (same known limit as DEC-115).
- Each removal shows in the Owner's weekly cancellation summary with its reason (FR-ADM-009).
- Orders "Waiting for customer's refund choice" are listed on the work page with the date the item was removed.
- **No-reply highlight (approved 2026-11-30):** if **3 days** pass after the removal and **no refund choice has been recorded**, the order moves to the top of that list with the tag **"No reply, 3 days"**. It is worked out when the page loads (removal date compared with today). No background job, no message to the customer, no automatic choice. The tag disappears as soon as staff record the customer's choice. Recording the choice within 3 days means the tag never shows.

Acceptance criteria:
- Given order IB-100023 paid LKR 9,000 by PayHere with Black tee M x2 at LKR 2,490, when staff remove 1 Black tee M, the order stays Packed, shows a removed amount of LKR 2,490 and a new total of LKR 6,510, stock is unchanged, the customer gets one "out of stock" email, and the order shows "Waiting for customer's refund choice".
- Given an order paid LKR 500 by PayHere and LKR 8,500 by an old credit code, when a LKR 2,490 item is removed, LKR 1,990 goes back to the old code at once and the cash part is LKR 500.
- Given the customer chooses store credit, a code for the cash part is created and emailed, and no Refund due flag is set.
- Given the customer chooses bank transfer, the Owner's page shows "Refund due: LKR 2,490, bank transfer" until the Owner records a transfer reference.
- Given staff try to remove every item in the order, the system tells them to cancel the whole order instead.
- Given the WhatsApp button is tapped for mobile 0771234567, WhatsApp opens to +94771234567 with the message filled in.
- Given an item was removed 3 days ago and no refund choice is recorded, the order shows "No reply, 3 days" at the top of the waiting list. Given the choice was recorded on day 2, no tag is shown.

## 3. Open items for this module

| ID | Question | Priority |
|---|---|---|
| (none) | OQ-012 answered 2026-11-30: Track my order approved | - |
