# 10. Marketing and Notifications

| | |
|---|---|
| **Module status** | Approved (all rules, DEC-156; alert data fields OQ-041 approved; GA4 and Meta gap OQ-042 accepted). **Split release (CR-011, DEC-158):** sign-ups at launch; sending, subscriber screen and analytics about one week after launch. That release needs the client's Meta Pixel ID (OQ-034) |
| **Last updated** | 2026-12-15 (P3a planning: sign-up limit details, DEC-186); 2026-12-02 (CR-011 release split, DEC-158, DEC-159, new OQ-060) |
| **Depends on** | [02-product-catalog.md](02-product-catalog.md) (variants, sold-out display), [03-inventory.md](03-inventory.md) (stock changes), [04-cart-checkout.md](04-cart-checkout.md) (newsletter sign-up points), [06-orders.md](06-orders.md) (email rules, secure token) |
| **Used by** | [08-admin.md](08-admin.md) (waiting counts, subscriber list), [01-scope-and-roles.md](01-scope-and-roles.md) §4 (who can export subscribers), [11-design-system.md](11-design-system.md) (cookie bar, footer, alert form look) |
| **Decisions** | DEC-019, DEC-020, DEC-029, DEC-030, DEC-076, DEC-092, DEC-096 to DEC-117, DEC-156, DEC-158, DEC-159, DEC-186 in [decision-log.md](decision-log.md). Change requests CR-004, CR-011 |

## 1. What this module covers

| Topic | Status |
|---|---|
| Back-in-stock email alerts | Approved, section 2. **Form and saved alerts at launch; sending about one week after launch** (CR-011) |
| Newsletter list: sign-up points, footer sign-up, unsubscribe, consent records, export | Approved, section 3. **Sign-ups and consent records at launch; subscriber screen, marking unsubscribed and export about one week after launch** (CR-011) |
| Newsletter sending and SMS discount promotions | Post-launch, recorded in section 4 |
| Email volume check | Done, section 5 |
| Cookie consent banner, GA4, Meta Pixel, UTM tagging | Approved, section 6. **About one week after launch** (CR-011). At launch no banner shows and nothing loads |
| Under-18 handling | Parked. Nothing built at launch (DEC-117, OQ-018 Deferred) |

### 1.1 Release split (CR-011, DEC-158)

| Release | Requirements |
|---|---|
| Launch (around 2026-12-10) | FR-MKT-001 Notify me form and saved alerts, FR-MKT-005 waiting counts, FR-MKT-006 consent records, FR-MKT-007 footer sign-up, FR-MKT-017 alert data. The sign-up points in 04 (FR-CHK-015 bottom sheet, FR-CHK-016 Join line) |
| P9, about one week after launch | FR-MKT-002 to FR-MKT-004 alert sending (first run: DEC-159), FR-MKT-008 Owner marks as unsubscribed, FR-MKT-009 subscriber list and export, FR-MKT-012 to FR-MKT-015 cookie bar, GA4, Meta Pixel and the purchase event |

Until P9 ships: alerts are saved and stay Active, and no alert email is sent. No newsletters go out that week, so an unsubscribe request is noted by the shop and entered when the screen arrives. No cookie bar, no GA4, no Pixel. The database holds every P9 field from the start, so P9 needs no schema change.

Rule that applies to everything here: marketing consent is an active choice by the customer. Nothing is pre-ticked, and signing up for an alert or placing an order never subscribes anyone to marketing on its own (DEC-020).

**Which channel carries what** (DEC-104):

| Message type | Channel |
|---|---|
| Order, cancellation and exchange emails, back-in-stock alerts, credit codes | Email |
| Newsletter: new drops and arrivals | Email |
| Discount promotions (for example "15% off this weekend") | SMS only, after launch |

## 2. Back-in-stock alerts

### FR-MKT-001: "Notify me" form
**Status:** Approved · **Source:** DEC-019, DEC-020, DEC-096, DEC-099, DEC-110, FR-CAT-007

When the customer picks a sold-out colour and size, "Notify me when back in stock" replaces "Add to cart" (FR-CAT-007). Tapping it opens a small form (look in 11 §6.9):

| Element | Detail |
|---|---|
| Email | Required, valid email format |
| Checkbox | "Also send me new drops and arrivals". **Unticked** by default |
| Button | "Notify me" |
| After sign-up | Message on screen: "We'll email you when Black / M is back." **No confirmation email** is sent |

Rules:

| # | Rule |
|---|---|
| 1 | The alert is for that exact colour and size |
| 2 | Ticking the box also subscribes the email to the newsletter. Consent is saved with time and source, for example "Back-in-stock form, Oxford Shirt, Black / M, 2026-12-12 10:41" |
| 3 | Without the tick, the email gets the alert only and is never added to the newsletter list |
| 4 | The box is always shown, even for an email that is already subscribed. The page does not know who is typing, and hiding the box would show whether an email is on the list. If that email is already subscribed, ticking it changes nothing |
| 5 | If the same email already has an active alert for the same variant, no second alert is created. The customer sees the same success message |
| 6 | At most 10 sign-ups per hour from one device or IP, to stop spam. How it is counted: see DEC-186 under FR-MKT-007 |
| 7 | Follows the checkout mobile rules: email keyboard, tap targets at least 44 x 44 pixels, error under the field (FR-CHK-006) |

Acceptance criteria:
- Given Black / M is sold out, when the form opens, the checkbox is unticked.
- Given the customer enters an email, leaves the box unticked and taps "Notify me", the success message shows, the alert is saved, the email is not on the newsletter list and no email is sent.
- Given the customer ticks the box, the alert is saved and the email is subscribed with consent source "Back-in-stock form".

---

### FR-MKT-002: Sending alerts when stock comes back
**Status:** Approved · **Release:** P9, about one week after launch (CR-011) · **Source:** DEC-097, DEC-102 (CR-004), DEC-110, DEC-156, DEC-159

- An alert becomes **due** when its variant's stock goes from **0 to 1 or more** while the product is Published and the variant is switched on, or when the product comes back from Draft with stock (FR-MKT-003).
- **Grouping (CR-004):** when the first alert for an email address becomes due, the system waits **45 minutes** (flat). Every other alert for the same email that becomes due in that time is added. Then **one email** goes out listing all of them.
- Everyone waiting gets their email in the same way. There is no limit to as many people as units restocked. Whoever buys first gets it.
- Each alert in the email is then marked Sent and closed. If the variant sells out again later, the customer has to sign up again.
- Just before sending, stock is checked again. A variant that sold out again during the 45 minutes is left out of the email and its alert stays Active. If nothing in the group is still in stock, no email is sent.
- Any stock increase counts, whatever its reason in 03-inventory (FR-INV-002): New stock arrived, Stock count correction, Returned item back in stock, Shop sale undone, Order cancelled before shipping, Hold released.
- Emails are sent in the background. A failed send is retried and logged, like order emails (FR-ORD-008).
- **First run when sending goes live (DEC-159):** every Active alert whose variant is in stock at that moment (product Published, variant switched on) becomes due at once, then the normal 45-minute grouping applies. Alerts saved before then keep their 90 days from sign-up (FR-MKT-003).

Acceptance criteria:
- Given 4 people have active alerts for White / L and staff change its stock from 0 to 2, each of the 4 receives one email about 45 minutes later and all 4 alerts are marked Sent.
- Given one email has alerts for White / L and Black / M, and staff restock White / L, then Black / M 20 minutes later, that email receives **one** email listing both, about 45 minutes after the first restock.
- Given the same email's alerts become due 50 minutes apart, two separate emails are sent.
- Given those alerts were sent and the stock then goes 2, 0, 1, those people get no further email.
- Given White / L was restocked and sold out again before the 45 minutes ended, it is left out of the email and its alerts stay Active.
- Given 3 Active alerts for White / L were saved before sending went live and White / L is in stock at the first run, each of the 3 gets one email about 45 minutes after the first run (DEC-159).

---

### FR-MKT-003: Alert expiry and Draft products
**Status:** Approved · **Release:** P9, about one week after launch (CR-011) · **Source:** DEC-098, DEC-101

- An alert stays active for **90 days** from sign-up, then expires silently. No email is sent.
- While the product is in Draft or the variant is switched off, alerts for it are not sent.
- If the product is published again, or the variant switched back on, **with stock** before the alerts expire, the waiting alerts become due and are sent (DEC-101).

Acceptance criteria:
- Given an alert created on 2026-12-11 and the variant restocked 91 days later, no email is sent and the alert shows as Expired.
- Given an alert for a product in Draft, and staff publish it with stock 30 days later, the alert email is sent (after the 45-minute grouping wait).

---

### FR-MKT-004: The alert email
**Status:** Approved · **Release:** P9, about one week after launch (CR-011) · **Source:** DEC-099, DEC-102, DEC-110, DEC-156

- Every alert email has a "Stop these alerts" link at the bottom.
- One email lists every variant in the group (FR-MKT-002).
- Subject for one item: "Back in stock: Oxford Shirt, Black / M". For several items: "3 items you wanted are back in stock".
- Each item shows the photo of that colour, product name, colour, size, price and a "Shop now" button that opens the product page with that colour and size already selected. The email ends with "Stock is limited, so it may sell out again."
- "Stop these alerts" cancels all other active alerts for that email address. It uses a secure token so nobody can stop someone else's alerts. It does not unsubscribe from the newsletter.
- No newsletter "Join" line in alert emails.

---

### FR-MKT-005: Waiting counts in the admin
**Status:** Approved · **Source:** DEC-100, DEC-110, DEC-064

- Both the Owner and the Store Manager see **how many people are waiting** per variant, for example "White / L: 4 waiting".
- Shown on the work page card "Sold out with customers waiting" (FR-ADM-005) and on the product's stock screen.
- **Nobody, including the Owner, can see, search or export the email addresses of alert sign-ups.** Those people agreed to one restock email, not to being contacted. Only people who ticked the newsletter box appear on the newsletter list.
- The count includes only active alerts, not sent, expired or stopped ones.

Acceptance criteria:
- Given 4 active alerts for White / L, both roles see "White / L: 4 waiting" on the work page and the product's stock screen.
- No admin screen or export lists the email addresses of alert sign-ups.

---

### FR-MKT-017: Alert data
**Status:** Approved (OQ-041 answered, DEC-156)

| Field | Notes |
|---|---|
| Email | As entered |
| Product and variant | Colour and size |
| Created | Date and time |
| Status | Active, Due (in the 45-minute wait), Sent, Expired, Stopped |
| Sent or closed | Date and time |

How long closed alerts are kept before the email address is deleted is parked for 09 (NFR-PARK-002).

## 3. Newsletter list (email)

At launch the website **collects** the email newsletter list. It does not send newsletters itself until the post-launch release (DEC-103, FR-MKT-010).

### FR-MKT-006: Sign-up points and consent records
**Status:** Approved · **Source:** DEC-020, DEC-088, DEC-089, DEC-092, DEC-096, DEC-107, DEC-156

There are four ways onto the email list. All of them are an active choice by the person:

| Sign-up point | Requirement |
|---|---|
| Post-payment bottom sheet, "Yes, keep me posted" | FR-CHK-015 |
| "Join" line in the order confirmation email | FR-CHK-016 |
| Ticked box on the back-in-stock form | FR-MKT-001 |
| Footer sign-up | FR-MKT-007 |

Rules:
- **No confirmation email** ("please confirm your sign-up") is sent for any sign-up point (DEC-107). The person is subscribed straight away.
- Every sign-up and every unsubscribe is saved with the time and source, for example "Footer sign-up, 2026-12-14 21:05" or "Unsubscribed, 2027-01-03 08:12". This history is kept even after someone unsubscribes, as proof of what they agreed to and when.
- One record per email address, with a status of **Subscribed** or **Unsubscribed**, plus the history above. Email addresses are compared without caring about capital letters.

Risk recorded with DEC-107: without a confirmation email, anyone can type someone else's address into the footer. The unsubscribe rule (FR-MKT-008) and the spam limit (FR-MKT-007) limit the harm. This was a plain reading of consent under Sri Lanka's data protection law, not legal advice.

---

### FR-MKT-007: Footer sign-up
**Status:** Approved · **Source:** DEC-092, DEC-106, DEC-107, DEC-156

- Shown in the footer of every customer page: "Get early access to new collections", **one email field** and a **Join** button. Nothing else (DEC-106).
- Tapping Join with a valid email subscribes it straight away and shows a short message under the field: "You're in! Watch your inbox for new drops."
- If the email is already subscribed, the same message shows and nothing changes. The form never reveals whether an email is already on the list.
- An invalid email shows "Enter a valid email address" under the field.
- At most 10 sign-ups per hour from one device or IP, as on the alert form.
- How the limit works (DEC-186), for both forms: it counts by IP, stored only as a hash. If no IP can be read, the limit is skipped and a warning is logged, rather than all visitors sharing one count. Limit records older than 24 hours are deleted during each check.

Acceptance criteria:
- Given a visitor enters a valid email and taps Join, the email is Subscribed with source "Footer sign-up" and the success message shows. No email is sent.
- Given the footer, it has exactly one input field and one button.

---

### FR-MKT-008: Unsubscribing
**Status:** Approved · **Release:** the Owner's "mark as unsubscribed" in P9, about one week after launch (CR-011) · **Source:** DEC-108, DEC-156

- **Every newsletter has a one-tap unsubscribe link** (DEC-108). No login, no typing, no "are you sure" form. It uses a secure token, so nobody can unsubscribe someone else.
- **Someone who unsubscribes is never added back automatically.** They are only subscribed again if they sign up again themselves through one of the four sign-up points (DEC-108).
- Because signing up again must be their own choice, the bottom sheet and the Join line are still offered to an unsubscribed buyer. Tapping "Yes" or "Join" is them signing up again.
- At launch the website sends no newsletters, so its own unsubscribe link arrives with the built-in sender (FR-MKT-010). Until then:
  - newsletters sent from an outside tool use that tool's unsubscribe link;
  - the Owner can mark an email as Unsubscribed in the admin, for example when someone asks by phone or unsubscribes in the outside tool. This is saved in the history with source "Marked by Owner".

Acceptance criteria:
- Given the Owner marks a subscriber as unsubscribed, their status becomes Unsubscribed, the time and source are saved and they are left out of every later export.
- Given an unsubscribed email, no system action (an order, an alert, an export or import) changes it back to Subscribed. Only a new sign-up by the person does.

---

### FR-MKT-009: Viewing and exporting the subscriber list
**Status:** Approved · **Release:** P9, about one week after launch (CR-011) · **Source:** DEC-105, 01 §4, DEC-156

- **Only the Owner** can see the subscriber list and export it. The Store Manager cannot (01 §4).
- Until the built-in sender exists, the Owner can download the list as a CSV file to use in an outside email tool such as Mailchimp or Brevo.
- The export holds only **Subscribed** emails, with the date and source of sign-up.
- Each export is logged with who and when (FR-ROL-002).
- The export screen shows a short note: "People who unsubscribe in your email tool are not removed here automatically. Mark them as unsubscribed here too, so they are never exported again."

Acceptance criteria:
- Given a Store Manager, the subscriber list and export are not available, and a direct request is refused (FR-ROL-001).
- Given 120 Subscribed and 8 Unsubscribed emails, the Owner's export contains 120 rows.

## 4. After launch (recorded now, not built at launch)

### FR-MKT-010: Built-in newsletter sender
**Status:** **Deferred to a release after launch** (DEC-103) · **Do not build in the launch version**

- Newsletters (new drops and arrivals) will be written and sent by email from the admin. The client is told clearly that this comes after launch.
- Must include the one-tap unsubscribe link (FR-MKT-008) and send only to Subscribed emails.
- **No hard limit** on how often newsletters are sent and no reminder in the system (DEC-109).
- Who can send, and the design of the send screen, will be specified when this release is planned. Whether it is part of the Starter price is OQ-040.

---

### FR-MKT-011: Discount promotions by SMS
**Status:** **Deferred to a release after launch** (DEC-104) · **Do not build in the launch version**

- Discount promotions go **only by SMS**. They never go by email. New drops and arrivals stay on email.
- This comes with coupons and discounts, which are already a post-launch release (DEC-022).
- Needs its **own opt-in** for the mobile number (DEC-020). Where it appears and its wording: OQ-038.
- Every promotional text needs a way to opt out.
- Needs an SMS provider account in Sri Lanka, a registered sender name and a cost per message (OQ-039).

## 5. Email volume check

Review on 2026-11-24, updated 2026-11-30:

| Journey | Emails | Verdict |
|---|---|---|
| Normal order | 2 (confirmation, shipped) | Fine |
| Re-delivery after a returned parcel | 1 more (new Shipped email, FR-ORD-004) | Fine |
| Cancellation | At most 2 more (request received, result) | Fine |
| Item removed as out of stock | 1 (out of stock email), plus the credit code email if store credit is chosen | Fine |
| Exchange | At most 3, spread over days or weeks | Fine |
| Back-in-stock, waiting on several variants | Grouped into one email within 45 minutes (CR-004) | Fine |
| Newsletters (after launch) | No system limit | Covered by written guidance at handover (DEC-109) |
| Sign-up confirmations | None (DEC-099, DEC-107) | Fine |

Handover guidance for the client is kept in `client-handover/`, not here.

## 6. Cookie consent and analytics

### FR-MKT-012: Cookie consent banner
**Status:** Approved · **Release:** P9, about one week after launch (CR-011) · **Source:** DEC-076, DEC-111, DEC-113, DEC-156

- A slim bar at the bottom of the screen on the visitor's first page (look in 11 §6.10).
- Two buttons, **Accept** and **Reject**, the **same size and the same visual weight**. Reject is never smaller, greyed out or hidden behind another step (DEC-111).
- No "Customise" option at launch.
- The choice is remembered for **6 months**, then the banner asks again (DEC-113).
- A **"Cookie settings"** link in the footer of every page opens the banner again so the visitor can change their choice at any time (DEC-113).
- Wording: "We use cookies to understand how people use our site and to improve our ads." with a link to the Privacy Policy.
- The choice is saved in the visitor's browser only. Nothing is saved on the server.
- While the banner is open, the page underneath still works. On checkout the page leaves enough space at the bottom that the bar never covers the Pay button. On the product page, the phone's sticky Add to cart bar sits above it (11 DES-052).
- On the confirmation page, if the banner is still unanswered, it hides while the newsletter bottom sheet (FR-CHK-015) is open and comes back after the sheet closes.

Acceptance criteria:
- Given a first-time visitor, the bar shows with Accept and Reject at the same size.
- Given the visitor taps Reject, the bar does not show again for 6 months on that browser, unless they tap "Cookie settings".
- Given "Cookie settings" in the footer is tapped, the bar opens again and the new choice replaces the old one.

---

### FR-MKT-013: What loads before and after consent
**Status:** Approved · **Release:** P9, about one week after launch (CR-011) · **Source:** DEC-076, DEC-112

- **GA4 and the Meta Pixel do not load at all** until the visitor taps Accept. If they tap Reject or never answer, neither loads on any page (DEC-112).
- If the visitor changes from Accept to Reject later, both stop loading from the next page onward.
- Known effect, accepted in DEC-076: visitors who reject, ignore the banner or use ad blockers are not counted.
- Google Consent Mode is not used.

Acceptance criteria:
- Given a visitor who has not answered the banner, no request goes to Google Analytics or Meta.
- Given the visitor taps Accept, GA4 and the Pixel start on that page without a reload.

---

### FR-MKT-014: Tracked events
**Status:** Approved · **Release:** P9, about one week after launch (CR-011) · **Source:** DEC-076, DEC-156

| Step | Meta Pixel event | GA4 event |
|---|---|---|
| Any page view | PageView | page_view |
| Add to cart | AddToCart | add_to_cart |
| Checkout page opened | InitiateCheckout | begin_checkout |
| Order confirmed Paid | Purchase | purchase |

Only sent for visitors who tapped Accept (FR-MKT-013). Server-side tracking (Meta Conversions API) is not included (DEC-076).

---

### FR-MKT-015: Purchase event sent exactly once
**Status:** Approved · **Release:** P9, about one week after launch (CR-011) · **Source:** DEC-114, DEC-115, DEC-156

- The purchase event is sent **only after the order is confirmed Paid** through the PayHere server notification (FR-PAY-004). Never on "Checking your payment...", a failed payment or an expired order.
- It is sent **once per order**. Refreshing the confirmation page, going back to it, opening it again from the email link or having it open in two tabs must not send it again.
- The "already sent" mark is **saved on the server against the order**, not only in the browser (DEC-114).
- **Value = the cash paid through PayHere, in LKR.** Store credit used on the order is left out (DEC-114).
- An order paid fully with store credit is still reported as a purchase, with value 0.
- The event includes the order number, so GA4 can also ignore duplicates on its side.
- If the visitor taps Accept on the confirmation page before the event was sent, it is sent then. If they reject, it is never sent for that order.
- **Known limit (DEC-115):** a paid order later cancelled, or with items removed, stays counted at its original value in Meta and GA4. Real sales figures come from the admin reports.
- **Accepted gap (OQ-042, DEC-156):** a purchase is not reported when the customer pays but never comes back to the confirmation page, or when a payment arrives after the hold ran out. No server-side tracking at launch.

Acceptance criteria:
- Given order IB-100001 is confirmed Paid and the customer refreshes the confirmation page three times, exactly one purchase event is sent.
- Given the confirmation page is opened again from the email link on another device, no purchase event is sent.
- Given a LKR 4,000 order paid with LKR 1,500 store credit and LKR 2,500 through PayHere, the purchase value sent is 2,500 LKR.
- Given the payment failed, no purchase event is sent.

---

### FR-MKT-016: UTM tagging
**Status:** Approved as a handover item · **Source:** DEC-030, DEC-116

- GA4 reads UTM tags on links automatically, so the website needs **no extra work**.
- At handover, the client gets ready-made tagged links and a short guide (kept in `client-handover/`). Tagged links use lower case and the same few source names every time (instagram, facebook, tiktok, whatsapp).

## 7. Open items for this module

| ID | Item | Priority |
|---|---|---|
| OQ-018 | Under-18 handling, parked (DEC-117) | Deferred |
| OQ-034 | Client's Meta Pixel ID | Major (needed for P9, about one week after launch, CR-011) |
| OQ-060 | Will the client run Meta ads in launch week? If yes, the cookie bar and Pixel move back to launch | Major (ask the client) |
| OQ-038 | Where the SMS discount opt-in appears, and its wording | Minor (post-launch) |
| OQ-039 | SMS provider, sender name, cost per message: who sets it up and pays | Minor (post-launch) |
| OQ-040 | Are the built-in sender and SMS promotions part of the Starter price or a paid add-on? | Major (scope) |
| NFR-PARK-002 | How long closed alert data is kept | Parked for 09 |
