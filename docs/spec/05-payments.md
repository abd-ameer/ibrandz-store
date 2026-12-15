# 05. Payments

| | |
|---|---|
| **Module status** | Draft. All rules Approved except FR-PAY-007 (late payment after the hold, OQ-023, kept open by Abdullah). Koko release blocked by OQ-044 to OQ-046 |
| **Last updated** | 2026-12-16 (P3B-07 build review: a hold's "Already sold in shop" units are excluded from release, DEC-190, CR-020); 2026-11-30 (Proposed rules approved, DEC-156; refund table updated for DEC-148 and DEC-151) |
| **Depends on** | [04-cart-checkout.md](04-cart-checkout.md), [06-orders.md](06-orders.md), [07-shipping-returns.md](07-shipping-returns.md) (store credit), [03-inventory.md](03-inventory.md) (stock) |
| **Used by** | 03-inventory (stock reservation), 08-admin (refund recording) |
| **Decisions** | DEC-008 to DEC-010, DEC-023, DEC-032, DEC-043, DEC-044, DEC-051, DEC-052, DEC-061, DEC-120, DEC-123, DEC-135, DEC-148, DEC-151, DEC-156, DEC-190, CR-020 in [decision-log.md](decision-log.md) |

## 1. What this module covers

How customers pay through PayHere (and Koko after launch), how the system decides an order is paid, what happens when payment fails or is abandoned, how stock is held during payment, and how refunds are recorded.

## 2. Key terms

| Term | Meaning |
|---|---|
| Payment attempt | One trip from the site to PayHere's checkout page for one order |
| Return page | The page PayHere sends the customer back to. **Not** proof of payment |
| Payment notification | PayHere's server-to-server message to our site with the payment result (the `notify_url` call) |
| Reservation | Stock set aside for an order while the customer is on PayHere |
| Awaiting payment | Order created, customer sent to PayHere, result not known yet |
| Koko | Buy now, pay later service. Customer pays Koko in instalments, Koko pays the shop. After launch (FR-PAY-011) |

## 3. Requirements

---

### FR-PAY-001: PayHere is the only payment method at launch
**Status:** Approved · **Source:** DEC-008, DEC-009

- All orders are paid online through PayHere's hosted checkout page.
- There is no cash on delivery, bank transfer or slip upload for customers.
- Card details are never entered on or stored by our site. They only go to PayHere.
- Koko is added after launch (FR-PAY-011, CR-005).

---

### FR-PAY-002: Room for more payment methods
**Status:** Approved · **Source:** DEC-010

- Each order stores which payment method was used: `payhere` at launch, plus `store_credit` for an order paid fully with a credit code, which skips PayHere (DEC-156 d); `koko` after launch. *(Wording clarified 2026-12-02; no change in behaviour.)*
- Adding a method later (for example bank transfer) must not require changing the fulfilment statuses after Paid (FR-ORD-003). The new method only needs its own way of reaching Paid.

---

### FR-PAY-003: Going to PayHere
**Status:** Approved · **Source:** DEC-023, DEC-156

1. The customer completes checkout details (04-cart-checkout).
2. The system checks every item is still available (stock and published status). If not, the customer goes back to the cart with a message and nothing is created.
3. The system creates the order in **Awaiting payment** with its final totals: subtotal, discount (0), store credit applied, delivery fee, total (DEC-023, FR-ORD-002).
4. The system reserves the stock (FR-PAY-006) and any store credit used (FR-CRD-005).
5. The customer is sent to PayHere with the order number and the total in LKR.

If store credit covers the whole total, the order goes straight to **Paid** without PayHere (approved 2026-11-30).

Acceptance criteria:
- Given a cart item sold out since it was added, when the customer clicks Pay, they stay on the site, see which item is unavailable, and no order is created.
- Given a valid checkout, an order exists in Awaiting payment before the customer reaches PayHere.
- Given a credit code covers the full total, tapping Pay makes the order Paid without going to PayHere, and the confirmation page and bottom sheet show as normal.

---

### FR-PAY-004: Only PayHere's server notification confirms payment
**Status:** Approved · **Source:** DEC-051

Rules:
- An order becomes **Paid** only when a payment notification arrives from PayHere and passes all checks:
  - The signature (`md5sig`) is valid, using the merchant secret.
  - Merchant ID, order number, amount and currency (LKR) match the order exactly.
- The return page never marks an order as paid. It shows "Checking your payment..." and then the order's real status.
- A notification that fails checks is logged and ignored. A notification whose amount does not match is logged and the order is flagged for the Owner (Needs attention, FR-ADM-006).

Acceptance criteria:
- Given a customer opens the return URL directly without paying, the order stays Awaiting payment.
- Given a notification with a wrong signature, the order status does not change and the event is logged.
- Given a valid success notification for LKR 2,490 on an order of LKR 2,490, the order becomes Paid.

---

### FR-PAY-005: Handling payment results
**Status:** Approved · **Source:** DEC-043, DEC-156

| PayHere result | Order becomes | Stock | Customer sees |
|---|---|---|---|
| Success | Paid | Reservation becomes a sale | Confirmation page + confirmation email (FR-ORD-008) |
| Cancelled by customer | Payment failed (cancelled) | Released straight away | "Payment cancelled", link back to cart with items restored |
| Failed | Payment failed (cancelled) | Released straight away | "Payment failed", link back to cart with items restored |
| Pending | Stays Awaiting payment | Stays reserved until the timeout (FR-PAY-006) | "We're confirming your payment" |
| Chargeback | Stays as it was, flagged | No change | Nothing. The Owner is notified on the Needs attention card and handles it by hand |

Rules:
- There is no retry on the same order (DEC-043). After a failure the customer starts a fresh checkout from their restored cart. That creates a new order number.
- Orders in Awaiting payment, Payment failed or Expired are hidden from the admin's main order list by default, so staff only see real orders. A filter shows them when needed.

Acceptance criteria:
- Given a customer taps Cancel on PayHere, when they return, the order is cancelled, the reserved stock is available again, and their cart still contains the items.

---

### FR-PAY-006: Stock reservation while paying (10 minutes)
**Status:** Approved · **Source:** DEC-044, DEC-190 (CR-020)

Rules:
- Stock is reserved when the customer is sent to PayHere (FR-PAY-003 step 4).
- A reserved unit counts as unavailable to every other shopper.
- The reservation is released:
  - straight away on a failed or cancelled result (FR-PAY-005), or
  - **10 minutes** after the order was created if no final result has arrived. The order becomes **Expired**.
- **A unit the reservation holds that has been marked "Already sold in shop" (FR-INV-004) is never released back to stock (DEC-190, CR-020).** That unit already left the shelf through a shop sale, which already took its stock to 0; releasing it anyway would restore stock that does not exist. Only the reservation's remaining, unmarked units are released.
- The release must run even if no one visits the site (a scheduled job, or a check on every stock read; developer's choice).
- A shop sale that clashes with a live reservation shows the warning in FR-INV-004.

Acceptance criteria:
- Given the last "Black / M" is reserved, another shopper sees it as Sold out.
- Given the customer closes the PayHere tab, after 10 minutes the order is Expired and "Black / M" is available again.
- Given a reservation of 2 "Black / M" where 1 was marked "Already sold in shop" (FR-INV-004) and the order then fails, is cancelled, or expires, only the 1 unmarked unit is released; stock does not go up by 2.
- Given a reservation of 1 "Black / M" that was marked "Already sold in shop" and the order then fails, is cancelled, or expires, no unit is released and stock stays at 0.

---

### FR-PAY-007: Payment success arrives after the reservation expired
**Status:** **Open (OQ-023)** · Abdullah kept this open on 2026-11-30 · **Do not build the handling beyond logging until it is decided**

This can happen if the customer takes longer than 10 minutes on PayHere. The money is taken but the order is Expired.

Proposed rule (not approved):
- If all items are still in stock, the order becomes Paid as normal and the stock is deducted.
- If any item has been sold in the meantime, the order becomes Paid with an "Item missing" flag and goes through the missing item flow (FR-INV-005, FR-ORD-010 or a full "Out of stock" cancellation).

Until OQ-023 is decided, the build must at least: log such a notification, keep the payment reference on the order, and show the order on the Owner's Needs attention card so nothing is lost.

---

### FR-PAY-008: Duplicate notifications
**Status:** Approved · **Source:** DEC-156

PayHere may send the same notification more than once. Processing must be idempotent: a second success notification for an order that is already Paid changes nothing and sends no second email.

Acceptance criteria:
- Given the same valid success notification arrives twice, the order is Paid once, stock is deducted once, and one confirmation email is sent.

---

### FR-PAY-009: Refunds
**Status:** Approved · **Source:** DEC-052, DEC-061, DEC-123, DEC-135, DEC-139, DEC-148, DEC-151

| Case | Refund | How it is paid | Source |
|---|---|---|---|
| Customer asks to cancel before shipping | Store credit code (FR-CRD-001) | Code emailed | DEC-052 |
| Change-of-mind return, or wanted size sold out on an exchange | Store credit code (FR-CRD-001) | Code emailed | DEC-026, DEC-048 |
| Shop at fault: wrong item or damaged item sent | **Money refund**, including the delivery fee for the item | PayHere full refund if the whole order is refunded, otherwise bank transfer | DEC-123, DEC-139 |
| Shop cancels a whole paid order for its own reason (out of stock, price error, delay, events outside its control) | **Money refund** | PayHere full refund | DEC-135 |
| Returned undelivered, courier or shop at fault, no re-delivery | **Money refund**, including the delivery fee | PayHere full refund | DEC-148 |
| Returned undelivered, customer at fault | Store credit minus delivery fee and return charge | Code emailed | DEC-138, DEC-148 |
| **Some** items missing (partial cancellation) | Customer chooses store credit or money | Credit code, or **bank transfer** | DEC-151, FR-ORD-010 |
| Payment arrives after the hold and the item has sold | Open | Open | OQ-023 |
| Koko orders | Open | Open | OQ-045 |

Rules:
- No automatic refunds through the PayHere API at launch.
- **PayHere only supports full refunds.** A partial refund must be paid to the customer by hand (PayHere help page "Refund Process", checked 2026-11-30). So any refund that is less than the full PayHere payment is paid by bank transfer.
- The Owner makes money refunds (in the PayHere merchant portal, or by bank transfer) and then records them in the admin: amount, date, method (PayHere or bank transfer), reference, reason. **Only the Owner can do this** (DEC-061, OQ-052).
- Bank details are never entered into or stored in the system (DEC-151).
- Orders waiting for a money refund carry a **"Refund due"** flag until the Owner records it (FR-ORD-007, FR-ORD-010).

---

### FR-PAY-010: Sandbox and live setup
**Status:** Approved · **Source:** DEC-032

- Development and testing use the PayHere sandbox.
- Merchant ID and secret are set through environment configuration, never written in the code.
- Switching to live needs only a config change once the merchant account is approved (OQ-015).
- PayHere must reach the payment notification URL. Before the host is set up, a temporary tunnel can be used for sandbox testing (NFR-HOST-001).

---

### FR-PAY-011: Koko (buy now, pay later)
**Status:** Approved (scope and timing, CR-005), details open · **Source:** DEC-120, DEC-010 · **Do not build in the launch version**

- Koko is a second payment method, offered at checkout next to PayHere. The customer pays in instalments to Koko, and the shop is paid by Koko.
- It is **part of the Starter package** but **not live on 2026-12-10**. It is added in a release straight after launch, as soon as Koko's merchant approval comes through (DEC-120).
- It uses the payment method field from FR-PAY-002 (`koko`) and the same fulfilment statuses after Paid (FR-ORD-003). Only the way of reaching Paid is new.
- The same rule as FR-PAY-004 applies: an order becomes Paid **only** through Koko's verified server-side confirmation, never through the return page.
- The same rules as PayHere apply for failed or cancelled results (FR-PAY-005) and duplicate confirmations (FR-PAY-008).

Open before this can be built:

| ID | Question |
|---|---|
| OQ-044 | Koko merchant registration: who applies, which documents, fees or commission, Koko's minimum and maximum order values, and by when |
| OQ-045 | Cancellations and returns on Koko orders under the store-credit rules (and money refunds for shop cancellations, DEC-135). Koko only refunds after the shop starts it in the Koko Merchant Operator Portal |
| OQ-046 | Whether the 10-minute stock hold (FR-PAY-006) is long enough for Koko's checkout |

*(Claude note)* The developer needs Koko's merchant integration documents and sandbox access before estimating this work.

## 4. Open items for this module

| ID | Question | Priority |
|---|---|---|
| OQ-023 | Rule for a success that arrives after the 10-minute reservation expired. Kept open by Abdullah | Blocking for FR-PAY-007 only |
| OQ-015 | PayHere merchant account approval timing | Go-live only |
| OQ-044 | Koko merchant registration and limits | Blocking (Koko release) |
| OQ-045 | Koko cancellations and returns vs store credit | Blocking (Koko release) |
| OQ-046 | Stock hold length for Koko checkout | Minor (Koko release) |
