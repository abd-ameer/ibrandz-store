# 04. Cart and Checkout

| | |
|---|---|
| **Module status** | Draft, Under Review. **Build unblocked** with placeholder delivery fees (DEC-152). The real rate card (OQ-002) is still needed **before go-live** |
| **Last updated** | 2026-11-30 (placeholder delivery fees) |
| **Depends on** | [02-product-catalog.md](02-product-catalog.md) (variants), [03-inventory.md](03-inventory.md) (stock), [05-payments.md](05-payments.md) (PayHere step), [07-shipping-returns.md](07-shipping-returns.md) (address fields, delivery fee, credit codes), [11-design-system.md](11-design-system.md) (look and layout, cart drawer on laptop and cart page on phone, DEC-142) |
| **Used by** | 05-payments, 06-orders (confirmation email), 10-marketing-notifications (newsletter list) |
| **Decisions** | DEC-011, DEC-020, DEC-021, DEC-077 to DEC-095, DEC-142, DEC-152 in [decision-log.md](decision-log.md) |

## 1. What this module covers

The guest cart, keeping the cart up to date, the one-page checkout, its fields and validation, the terms line, the confirmation page and the newsletter sign-up points after checkout. What happens from the Pay click to the payment result is in 05-payments (FR-PAY-003 to FR-PAY-005).

Guiding principle from Abdullah: **checkout should take as little effort as possible.** Every field and element must earn its place.

## 2. Cart

### FR-CHK-001: Guest cart kept in the browser for 7 days
**Status:** Approved · **Source:** DEC-011, DEC-077

- No account is needed. The cart is saved in the customer's browser.
- It is kept for **7 days** from the last time it was changed, then cleared.
- The cart belongs to one browser on one device. Items added on a phone do not appear on a laptop. This is expected without accounts.
- Nothing is saved on the server for a cart, and no stock is held (FR-CHK-005).
- How the cart is shown (drawer on laptop, separate page on phone and tablet) is in 11-design-system (DEC-142).

Acceptance criteria:
- Given a customer adds an item and comes back 6 days later in the same browser, the item is still in the cart.
- Given the cart was last changed 8 days ago, opening the site shows an empty cart.

---

### FR-CHK-002: Adding to the cart
**Status:** Approved · **Source:** DEC-078, DEC-093, FR-CAT-007

- A colour and size must be chosen first (FR-CAT-007).
- There is **no per-item quantity limit**. A customer can add any quantity up to the stock available for that variant.
- If the customer tries to add more than is in stock, the quantity is capped at the available amount with the message "Only 3 left in this size".

Acceptance criteria:
- Given "Black / M" has 3 in stock and the customer tries to add 5, the cart holds 3 and shows "Only 3 left in this size".

---

### FR-CHK-003: What the cart shows
**Status:** Approved · **Source:** DEC-093

| Element | Detail |
|---|---|
| Each line | Photo of the chosen colour, product name, size, colour, quantity (changeable), unit price, line total, Remove |
| Subtotal | Sum of line totals |
| Delivery | "Calculated at checkout". The real fee appears at checkout once the district is chosen (FR-CHK-008) |
| Button | "Checkout". Disabled while any line is blocked (FR-CHK-004) |

There are no newsletter or sign-up prompts in the cart.

---

### FR-CHK-004: Keeping the cart up to date
**Status:** Approved · **Source:** DEC-080, DEC-093, NFR-PARK-001

Every time the cart or checkout page opens, the system checks each line against the current price, stock and published status.

Rules:
- The cart shows **straight away** from what is saved in the browser. The check runs as one small background request and only changes the lines that need it, so it never slows the page (performance target in 09, NFR-PERF-002).

| Situation | What the customer sees | Can they check out? |
|---|---|---|
| Price went up or down | The line shows the new price with a small "Price updated" note | Yes |
| Variant sold out | Line greyed out, "Sold out" label, Remove button | No, until removed |
| Product unpublished (moved to Draft) | Same as sold out, with the label "No longer available" | No, until removed |
| Fewer in stock than the quantity in the cart | Quantity lowered to what is available, with "Only 2 left, quantity updated" | Yes |

Acceptance criteria:
- Given a line was LKR 2,490 when added and the price is now LKR 2,690, opening the cart shows LKR 2,690 and "Price updated".
- Given one line is sold out, the Checkout button is disabled and the sold-out line has a Remove button. After removing it, the button works again.
- Given a product in the cart was moved to Draft, its line shows "No longer available" and must be removed before checkout.
- Given the cart has 4 of a variant and only 2 are left, the line shows quantity 2 and "Only 2 left, quantity updated".

---

### FR-CHK-005: No stock hold in the cart
**Status:** Approved · **Source:** DEC-044

Adding to the cart does not reserve stock. Stock is only held during the 10 minutes on PayHere (FR-PAY-006). Another shopper can buy the last item while it sits in someone's cart. FR-CHK-004 then shows it as sold out.

## 3. Checkout page

### FR-CHK-006: One page, mobile-first
**Status:** Approved · **Source:** DEC-081, DEC-090, DEC-093

All of checkout is on one page, in this order:

1. **Contact:** email, then mobile number
2. **Delivery address:** fields in FR-CHK-007
3. **Order summary:** items, subtotal, delivery fee, store credit code field (FR-CHK-009), total
4. **Pay button** with the terms line under it (FR-CHK-011)

There is **no newsletter checkbox** at checkout (DEC-090). Sign-up happens after payment (FR-CHK-015).

Measurable mobile rules:
- Single column on phones, no sideways scrolling at 360 pixels wide.
- Buttons and checkboxes at least 44 x 44 pixels to tap.
- Email field opens the email keyboard, mobile field opens the number keypad.
- Fields support the phone's autofill (name, email, phone, address).
- Errors show under the field they belong to, as soon as the customer leaves that field, not only after tapping Pay.
- The Pay button shows the total, for example "Pay LKR 5,290".

Acceptance criteria:
- Given a 360-pixel-wide screen, the checkout page has no sideways scrolling.
- Given the customer taps the mobile field, the number keypad opens.
- Given the customer leaves the email field with "abc@", an error shows under that field straight away.

---

### FR-CHK-007: Checkout fields and validation
**Status:** Approved · **Source:** DEC-079, DEC-082, DEC-093, FR-SHP-001

| Field | Required | Rule |
|---|---|---|
| Email | Yes | Valid email format |
| Mobile number | Yes | Sri Lankan mobile: 10 digits starting with 07. Also accept +94 7X... and save it as 07X... |
| Full name | Yes | 2 to 80 characters |
| Address line 1 | Yes | 5 to 120 characters |
| Address line 2 | No | Up to 120 characters |
| City | Yes | 2 to 60 characters |
| District | Yes | Picked from a dropdown of the 25 districts |

Not included: order note (DEC-083), account creation (DEC-012), newsletter checkbox (DEC-090), billing address (PayHere collects card details itself, DEC-093).

Acceptance criteria:
- Given the mobile number "0771234567", it is accepted. Given "+94771234567", it is accepted and saved as "0771234567". Given "077123", the field shows "Enter a 10-digit mobile number".
- Given no district is chosen, the Pay button shows the error "Choose your district" and the customer is not sent to PayHere.

---

### FR-CHK-008: Delivery fee at checkout
**Status:** Approved (mechanism and who manages it). Real fees still from OQ-002. **Placeholder fees approved for the build** (DEC-152) · **Source:** DEC-082, DEC-091, DEC-093, DEC-152

- Each district belongs to one delivery fee category (for example Colombo, suburbs, outstation). The client expects 2 to 3 categories.
- The fee appears in the order summary as soon as a district is chosen and updates if the district changes.
- The categories, their fees and which district belongs to which category are managed in the admin Settings, **by the Owner only** (DEC-091).
- The fee is saved on the order (FR-ORD-002).
- Whether weight also matters, and the actual categories and fees: OQ-002.

**Placeholder fees (DEC-152).** So development and testing can go ahead before the courier rate card arrives, the system is seeded with these values. They are **not real prices**. They live in the admin Settings like any other fee setting, so replacing them later needs no code change.

| Category *(placeholder)* | Districts | Fee *(placeholder)* |
|---|---|---|
| Colombo | Colombo | LKR 350 |
| Western Province | Gampaha, Kalutara | LKR 400 |
| Rest of the island | The other 22 districts | LKR 450 |

Rules:
- The placeholder values are seed data only. They must be **replaced with the client's rate card before go-live** (OQ-002). The launch checklist includes this check.
- If the rate card adds weight-based fees, that is a new requirement and goes through the normal process. The placeholders assume a flat fee per category.

---

### FR-CHK-009: Store credit code field
**Status:** Approved · **Source:** DEC-027, DEC-094, DEC-124

- The field is **always visible** in the order summary, with an Apply button. It is not hidden behind a link (DEC-094).
- Suggested placeholder: "Store credit code".
- Applying, validating and using codes follow FR-CRD-003. The same field will take coupons later (DEC-022).

---

### FR-CHK-010: Newsletter checkbox at checkout
**Status:** **Superseded** (CR-003, DEC-090) · **Do not build**

Removed from checkout. Newsletter sign-up is handled by the post-payment bottom sheet (FR-CHK-015) and the email Join line (FR-CHK-016). The requirement ID is kept so it is not reused.

---

### FR-CHK-011: Terms line and policy links
**Status:** Approved · **Source:** DEC-084, DEC-085, DEC-093

- There is **no terms tick box**.
- Under the Pay button, one short line: "By clicking Pay now, you agree to our Terms and Conditions", where "Terms and Conditions" is a link.
- The Terms and Conditions page links to the Refund Policy, since refunds are store credit only and that is the rule most likely to be questioned.
- The site footer on every page links to: **Refund Policy, Privacy Policy, Terms and Conditions**. Each is its own page.
- These three pages are required by PayHere before it activates the merchant account (DEC-085). Who writes them: OQ-036.
- Nothing else about policies appears in the checkout. Keep it minimal.

---

### FR-CHK-012: Tapping Pay
**Status:** Approved · **Source:** DEC-093, FR-PAY-003

- Tapping Pay runs a final check of all fields and of price and stock (FR-PAY-003 step 2).
- If a price changed since the page loaded, the summary updates, the customer sees "Prices updated, please check your total", and they must tap Pay again. They are never charged an amount they did not see.
- After the first tap, the Pay button is disabled and shows "Processing..." so a double tap cannot create two orders.

Acceptance criteria:
- Given the customer taps Pay twice quickly, only one order is created.
- Given a price changed after the page loaded, tapping Pay shows the new total and "Prices updated, please check your total", and the customer is not sent to PayHere until they tap Pay again.

---

### FR-CHK-013: Things checkout does not have
**Status:** Approved

| Item | Status | Ref |
|---|---|---|
| Customer accounts or login | Deferred | DEC-012 |
| Per-item quantity limit | Not included | DEC-078 |
| Order note | Not included | DEC-083 |
| Terms tick box | Not included | DEC-084 |
| Newsletter checkbox (ticked or unticked) | Not included | CR-002, CR-003, DEC-090 |
| Billing address | Not included | DEC-093 |
| Remembering checkout details | Deferred | DEC-095 |
| Minimum order value | None for now, client to confirm | DEC-086, OQ-035 |
| Coupons | Deferred | DEC-022 |
| Cash on delivery | Excluded | DEC-008 |

---

### FR-CHK-014: Remembering checkout details
**Status:** **Deferred** (DEC-095) · **Do not build in the launch version**

Idea kept for later: the browser remembers contact and address details for 7 days after an order so repeat buyers don't retype them, with a "Not you? Clear details" link. Left out of launch because on a shared or family phone the next person would see the previous buyer's name, phone and address, and the phone's own autofill already helps repeat buyers.

## 4. After payment

### FR-CHK-015: Newsletter bottom sheet on the confirmation page
**Status:** Approved · **Source:** DEC-088, DEC-090, DEC-093

This is the **main** newsletter sign-up point for buyers.

When the customer returns from PayHere, the confirmation page first shows "Checking your payment..." and then "Order confirmed" with the order number and summary (FR-PAY-004). Then:

- **About 1 to 2 seconds after "Order confirmed" appears**, a small **bottom sheet** slides up from the bottom of the screen. The order details stay visible above it. It is not a full-screen pop-up.
- Content:

> **Be the first to know about new drops and arrivals**
> **[ Yes, keep me posted ]** (highlighted)   No thanks

Rules:

| # | Rule |
|---|---|
| 1 | Shown **only** once the order is confirmed as Paid. Never on "Checking your payment", a failed payment or an expired order |
| 2 | "Yes, keep me posted" uses the highlight colour. **"No thanks" must be clearly visible and easy to tap**, at least 44 x 44 pixels and readable text, not hidden or greyed out |
| 3 | The sheet can also be closed by swiping it down. Closing it this way counts as no answer, not as "No" |
| 4 | Tapping "Yes" subscribes **the order's email address**, with no typing. The request uses the order's secure token (FR-ORD-009), so nobody can subscribe someone else's email |
| 5 | The system saves the answer with the time and source, for example "Yes, post-payment sheet, IB-100001, 2026-12-11 14:03" |
| 6 | After "Yes", the sheet shows "You're in!" for about 2 seconds and closes. After "No thanks", it closes straight away |
| 7 | Not shown at all if that email is already subscribed, or if the customer already answered for this order (for example on a page refresh) |
| 8 | Also shown for orders paid fully with store credit (no PayHere step) |

Animation: slides up over about 300 ms with an ease-out curve. The page behind dims slightly but stays readable. A small drag handle at the top of the sheet. Slides back down the same way when closed.

Acceptance criteria:
- Given an order is confirmed as Paid and the email is not subscribed, the bottom sheet slides up within 2 seconds of "Order confirmed" appearing, and the order number stays visible above it.
- Given the customer taps "Yes, keep me posted", the email is subscribed, consent is saved with time and order number, and the sheet shows "You're in!".
- Given the customer taps "No thanks", the sheet closes and the answer "No" is saved for that order.
- Given the email is already a subscriber, the sheet does not appear.
- Given the payment failed, the sheet does not appear.

---

### FR-CHK-016: "Join" line in the order confirmation email
**Status:** Approved · **Source:** DEC-089, DEC-021 (b)

The backup sign-up point. The order confirmation email (FR-ORD-008) can include one small line near the bottom, for example "Want early access to new drops? **Join**".

| Situation when the email is sent | Join line |
|---|---|
| Customer tapped "Yes" on the sheet | Left out |
| Customer tapped "No thanks" | Left out |
| Customer gave no answer (closed the page, swiped the sheet away) | Included, one small line, not a banner |
| Email is already a subscriber | Left out |

- Tapping **Join** subscribes the order's email through a secure one-time link and opens a simple page saying "You're subscribed".
- If the person is already subscribed by then (for example they tapped "Yes" after the email was sent), the page says "You're already subscribed" and nothing changes.
- Consent is saved with time and source ("Join link, order confirmation email, IB-100001").
- No other order email (shipped, cancellation, exchange) has sign-up prompts.

Acceptance criteria:
- Given the customer tapped "No thanks" before the confirmation email was sent, the email has no Join line.
- Given the customer gave no answer, the email has one Join line, and tapping it subscribes the order's email and shows "You're subscribed".

## 5. Open items for this module

| ID | Question | Priority |
|---|---|---|
| OQ-002 | Real delivery fee categories, fees, and which districts belong to which. Placeholders in use until then (DEC-152) | **Go-live blocker** (no longer blocks the build) |
| OQ-035 | Minimum order value? | Minor |
| OQ-036 | Answered: we send templates, client fills them in (DEC-129). Return date still needed | Go-live |
