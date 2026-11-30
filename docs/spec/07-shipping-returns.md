# 07. Shipping, Exchanges and Store Credit

| | |
|---|---|
| **Module status** | Draft. All rules Approved (Proposed rules approved 2026-11-30, DEC-156). Build uses placeholder delivery fees (DEC-152); the real rate card (OQ-002) is needed before go-live. Client answers still open: OQ-005 (rest), OQ-028 (rest), OQ-029, OQ-050 |
| **Last updated** | 2026-11-30 (DEC-152 placeholder fees, DEC-148 undelivered parcels, FR-RET-005 superseded by 03-inventory, DEC-156) |
| **Depends on** | [06-orders.md](06-orders.md), [05-payments.md](05-payments.md), [03-inventory.md](03-inventory.md) (stock effects), [01-scope-and-roles.md](01-scope-and-roles.md) (permissions) |
| **Used by** | [04-cart-checkout.md](04-cart-checkout.md) (address fields, delivery fee, credit code entry), 08-admin |
| **Decisions** | DEC-002, DEC-024 to DEC-028, DEC-047, DEC-048, DEC-050, DEC-052, DEC-060, DEC-074, DEC-082, DEC-122 to DEC-124, DEC-126, DEC-135, DEC-136, DEC-138, DEC-139, DEC-147 to DEC-149, DEC-152, DEC-156 in [decision-log.md](decision-log.md) |

## Part A. Delivery

### FR-SHP-001: Delivery address
**Status:** Approved · **Source:** DEC-002, DEC-082, DEC-156

- Delivery anywhere in Sri Lanka. No other countries.
- Fields: full name, mobile number, address line 1, address line 2 (optional), city, and **district picked from a dropdown of the 25 districts**.
- Each district belongs to one delivery fee category (FR-CHK-008). The district exists so the fee can be worked out reliably, not because every district has its own fee.
- Validation rules for each field are in FR-CHK-007.

---

### FR-SHP-002: Delivery fee
**Status:** Approved (mechanism). Placeholder fees for the build (DEC-152). Real fees from OQ-002 before go-live

The fee depends on the delivery fee category of the customer's district (2 to 3 categories expected), based on the client's courier rate card. Whatever the rule, the fee must be shown to the customer **before** they go to PayHere and saved on the order. How it appears at checkout and the placeholder values: FR-CHK-008.

---

### FR-SHP-003: No free delivery at launch
**Status:** Approved (interim) · **Source:** DEC-024

No order value gives free delivery for now. OQ-003 asks the client whether they want a threshold.

---

### FR-SHP-004: Courier handover
**Status:** Approved (manual) · **Source:** DEC-006

The shop uses its own courier with no system integration. Staff book the courier themselves and record the tracking number when marking the order Shipped (FR-ORD-004).

---

### FR-SHP-005: Failed and lost deliveries
**Status:** Approved · **Source:** DEC-138, DEC-139 (d), DEC-148, CR-009

| Situation | What happens | Refund if cancelled |
|---|---|---|
| **Customer's fault**: wrong or incomplete address, cannot be reached, refuses the parcel without a fault | Shop contacts the customer. Re-delivery may cost an extra delivery fee, agreed before sending again | Customer chooses cancellation, or cannot be reached in a reasonable time: **store credit code** for the amount paid, minus the original delivery fee and any return charge. Amounts told first (DEC-138) |
| **Shop's or courier's fault, or lost in transit** | **Free re-delivery** | Only if it cannot be re-delivered (for example out of stock): **money refund** including the delivery fee (DEC-139, DEC-135) |

How the system records it (DEC-148, CR-009):
- While a re-delivery is arranged, the order **stays Shipped** and staff replace the courier and tracking number (FR-ORD-003, FR-ORD-004).
- If there will be no re-delivery, staff cancel the Shipped order with "Returned undelivered: customer" or "Returned undelivered: courier or shop" (FR-ORD-007).
- When the parcel arrives back, staff answer "Yes, sellable / No, damaged" for stock (FR-INV-009).

## Part B. Exchanges and returns

### FR-RET-001: Exchange request record
**Status:** Approved · **Source:** DEC-047

An exchange is a separate **exchange request** linked to the original order. The order itself stays Delivered, so sales figures stay correct. One order can have more than one exchange request (for example two items exchanged separately).

```text
Requested ──► Item received ──► Replacement shipped ──► Completed
    │               │
    │               └──► Credit issued ──► Completed
    └──► Declined
```

| Step | Meaning | Set by |
|---|---|---|
| Requested | Staff recorded the customer's request (FR-RET-003) | Staff |
| Declined | Not eligible (for example outside the window, or the item failed the condition check) | Staff, reason required |
| Item received | Returned item arrived at the shop and was checked. Staff answer "Yes, sellable / No, damaged" (FR-INV-009) | Staff |
| Replacement shipped | New size sent, tracking entered | Staff |
| Credit issued | Credit code created and emailed | System, when staff choose the credit outcome |
| Completed | Nothing left to do | System |

Both the Owner and the Store Manager can approve returns and choose outcomes (DEC-126).

---

### FR-RET-002: Who can request and when
**Status:** Approved · **Source:** DEC-122, DEC-139 (c)

- Only for orders that are Delivered.
- Within **7 days** of the delivery date (the date staff mark the order Delivered, FR-ORD-005).
- The item must be **unworn, unwashed, with tags still on**. Staff check this when the item arrives, and decline the exchange with a reason if it fails.
- **A declined item** is sent back to the customer, and **the customer pays** that courier fee. Staff tell the customer the amount before sending (DEC-139).
- **Return courier cost:** the customer pays for a change of mind or wrong size; the shop pays when the shop is at fault (wrong or damaged item).
- Items removed from an order as out of stock (FR-ORD-010) were never delivered and cannot be exchanged.
- Still open: who pays to send the replacement out on a size swap (OQ-005), and whether any items are never returnable (OQ-028).

Acceptance criteria:
- Given an order marked Delivered on 2026-12-12, staff can create an exchange up to and including 2026-12-19. On 2026-12-20 it is blocked with "Outside the 7-day return window".

---

### FR-RET-003: Customers contact the shop, staff create the exchange
**Status:** Approved (channels changed by CR-008) · **Source:** DEC-074, DEC-136

There is **no customer-facing exchange button** at launch. Customers ask by **email or WhatsApp**, by **phone**, or by **bringing the item to the shop** (DEC-136). Staff then create the exchange request in the admin. Photos of damaged or wrong items arrive by email or WhatsApp.

Why there is no button: many customers are not comfortable writing in English (DEC-074). WhatsApp voice notes, phone calls and shop visits cover them, and staff do the data entry.

The "Create exchange" screen must keep the record accurate with these rules:

| # | Rule | Purpose |
|---|---|---|
| 1 | An exchange can only be created from an existing order. Staff find it by order number or the customer's mobile number | No exchanges for orders that do not exist, customer details always correct |
| 2 | Staff tick the returned item from that order's items, shown with photo, size and colour. No typing of product details | Right product and size recorded |
| 3 | Reason is picked from a fixed list: wrong size, changed mind, defective, wrong item sent, other. Wanted size is picked from that product's sizes, with live stock shown | No typing mistakes, no request for a sold-out size without staff seeing it |
| 4 | The system checks the order is Delivered and within the return window, and blocks the request if not | Rules applied the same way every time |
| 5 | Saving the request sends the "Request received" email (FR-RET-006), listing exactly what was recorded | The customer can check the record and reply if it is wrong |
| 6 | The record stores which staff member created it and when | Accountability |

Acceptance criteria:
- Given staff search for an order that is Shipped but not Delivered, the Create exchange button is disabled with the message "Order not delivered yet".
- Given staff create an exchange for the Black / M item of order IB-100001 with reason "Wrong size" and wanted size L, the customer receives an email listing Black / M, Wrong size, Size L.
- Given an exchange is created, its history shows the staff member's name and the time.

A customer-facing, no-typing request button was considered and left out for launch (see DEC-074 notes).

---

### FR-RET-004: Exchange outcomes
**Status:** Approved · **Source:** DEC-048, DEC-123, DEC-139, DEC-149, DEC-156

After the returned item is received, staff choose one outcome:

| Outcome | When | What happens |
|---|---|---|
| **Size swap** | Customer wants another size of the same product, and it is in stock | The new size is sent out. No price difference, since all variants share one price (DEC-015). The new size comes off stock **as soon as staff record the swap** (FR-INV-010) |
| **Store credit** | Anything else: a different product, or the wanted size is sold out | A credit code for the item's value is emailed (FR-CRD-001). The customer places a normal new order and uses the code |

Rules:
- If the wanted size is in stock when requested but sold out by the time the item arrives, the outcome falls back to store credit.
- Only sizes with stock of at least 1 are offered for a swap (FR-INV-010).
- A swap to a different product is not allowed directly. It goes through store credit, so price differences are handled by checkout automatically.
- A swap keeps the same colour and changes the size only, until the client answers OQ-029.
- **Wrong or damaged items sent by the shop get a money refund** (DEC-123) of the price paid **plus the delivery fee paid for that item** (DEC-139), made and recorded by the Owner (FR-PAY-009). The shop also pays the courier both ways. Staff can still offer a replacement if the customer prefers.

---

### FR-RET-005: Stock effects
**Status:** **Superseded** by 03-inventory (FR-INV-009, FR-INV-010), 2026-11-30 · **Do not build**

The earlier proposal (stock back on "Item received" unless "Not resellable" is ticked; swap stock taken on "Replacement shipped") is replaced by the approved inventory rules: staff answer "Yes, sellable / No, damaged" when an item comes back (FR-INV-009), and a swap takes the new size off stock when it is recorded (FR-INV-010). The ID is kept so it is not reused.

---

### FR-RET-006: Exchange emails
**Status:** Approved · **Source:** DEC-050, DEC-074, DEC-156

At most 3 emails per exchange:

1. **Request received**: lists the item, size, colour, reason and wanted outcome exactly as staff recorded them, plus where and how to send the item back.
2. **Item received**.
3. One final email: either **Replacement shipped** with tracking, or **Your store credit** with the code.

A declined request gets one "Request declined" email with the reason (and the return courier fee, if the item has already arrived) instead of emails 2 and 3.

## Part C. Store credit codes

### FR-CRD-001: Issuing a credit code
**Status:** Approved · **Source:** DEC-026, DEC-027, DEC-052, DEC-135, DEC-138, DEC-139, DEC-148, DEC-151

- The system creates a credit code when:
  - staff choose the store credit outcome on an exchange, or
  - a paid order is cancelled before shipping **because the customer asked** (DEC-052): through the Request cancellation button (FR-ORD-006) or a staff cancellation with reason "Customer asked" (FR-ORD-007). The code value is the full amount paid. (OQ-050 asks the client whether this should become a money refund.)
  - a Shipped order is cancelled as **"Returned undelivered: customer"** (DEC-138, DEC-148). Value is the amount paid minus the original delivery fee and the return charge staff enter, never below 0.
  - the customer chooses **store credit** after a missing item is removed (FR-ORD-010, DEC-151). Value is the cash part of the removed amount.
- **No credit code** is created when the shop cancels a whole order for its own reason, or for "Returned undelivered: courier or shop". Those get a money refund (DEC-135, DEC-148).
- For exchanges, value = unit price paid for the returned item(s). **The delivery fee is not included** (DEC-139).
- The code is emailed to the email address on the original order.
- Refunds are store credit, not money (DEC-026, DEC-052), except the money-refund cases listed in FR-PAY-009.

---

### FR-CRD-002: Code format
**Status:** Approved · **Source:** DEC-156

Random and hard to guess, for example `IBC-7K3M-Q9XP` (12 characters, without look-alike characters such as 0/O and 1/I). Codes are unique and not case-sensitive.

---

### FR-CRD-003: Using a code at checkout
**Status:** Approved · **Source:** DEC-124

- Checkout has one code field (FR-CHK-009, the same field coupons will use later, DEC-022).
- The credit reduces the order total, including the delivery fee.
- If the credit covers the whole total, no PayHere step is needed (FR-PAY-003).
- Unused balance stays on the code (DEC-124).
- **Only one code per order** (DEC-124). Entering a second code shows "Only one code can be used per order".

Acceptance criteria:
- Given a code worth LKR 2,500 and an order total of LKR 3,800, the customer pays LKR 1,300 through PayHere and the code balance becomes 0.
- Given a code worth LKR 2,500 and an order total of LKR 1,900, the customer pays nothing and the code keeps LKR 600.
- Given an expired or unknown code, checkout shows "This code isn't valid" and the total does not change.

---

### FR-CRD-004: Expiry
**Status:** Approved · **Source:** DEC-124

Codes expire **3 months** after they are issued. The expiry date is shown in the email and at checkout.

---

### FR-CRD-005: Credit during payment
**Status:** Approved · **Source:** DEC-156

- The amount used is held when the order goes to Awaiting payment, so the same code cannot be spent twice at once.
- If the payment fails or expires, the held amount goes back to the code.
- It is taken for good when the order becomes Paid.

---

### FR-CRD-006: Credit on a cancelled order
**Status:** Approved · **Source:** DEC-156, DEC-151

If an order that used credit is cancelled, the credit used goes back to the original code, keeping its original expiry date. Any part paid through PayHere becomes a new credit code (FR-CRD-001) when the customer asked to cancel, or a money refund when the shop cancelled (FR-ORD-007). For a partial removal of a missing item, money is refunded first and only the part above the PayHere payment goes back to the code (FR-ORD-010).

---

### FR-CRD-007: Managing codes in the admin
**Status:** Approved · **Source:** DEC-060, DEC-156

Staff can see each code's original value, balance, expiry, linked order or exchange, and every use. **Only the Owner can void a code**, and a reason is required.

## Open items for this module

| ID | Question | Priority |
|---|---|---|
| OQ-002 | Real delivery fee categories, fees and district mapping. Placeholders in use (DEC-152) | Go-live |
| OQ-005 (rest) | Who pays to send the replacement out on a size swap | Major |
| OQ-050 | Customer cancellation refund: store credit or money (client fill-in) | Major |
| OQ-028 (rest) | Any items never returnable? | Minor |
| OQ-029 | Can a size swap also change colour? (Same colour only until answered) | Minor |
