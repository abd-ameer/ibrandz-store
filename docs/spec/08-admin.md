# 08. Admin

| | |
|---|---|
| **Module status** | Draft. All rules Approved (Proposed rules approved 2026-11-30, DEC-156). Screens from 03-inventory and FR-ORD-010 added. Only open link: OQ-052 (Store Manager money refunds, Owner only until answered) |
| **Last updated** | 2026-12-14 (P1-04 build review: invite-link message distinguishes "expired" from "replaced by a newer invite", DEC-172; corrects the P1-07 label used earlier the same day for this PR, which is actually P1-04); 2026-12-14 (P1-04 build review: password reset ends other sessions, Disable cancels any open invite/reset link, Re-enable auto-resends an invite when the account never activated, seed re-invite rule — DEC-168 to DEC-171); 2026-12-14 (lockout duration reverted to 15 minutes, CR-015, reversing CR-014 from earlier the same day; session-end-on-browser-close and the generic login message, DEC-165, DEC-166, stand); 2026-12-05 (admin back at `/admin` on the same site, CR-013 reverses CR-012); 2026-12-02 (Subscribers screen moves to about one week after launch, CR-011); earlier 2026-11-30 (inventory and order screens, Subscribers screen, DEC-156) |
| **Depends on** | [01-scope-and-roles.md](01-scope-and-roles.md) (permissions), 02, 03, 05, 06, 07, 10 |
| **Decisions** | DEC-053 to DEC-071, DEC-143 to DEC-151, DEC-156, DEC-164 to DEC-172 in [decision-log.md](decision-log.md) |

Who can do what is defined only in the permission matrix in **01 §4**. This module defines the admin screens and behaviour. The admin uses the same font and colour tokens as the customer site but is a plain working tool (11-design-system §12).

## 1. Access and accounts

### FR-ADM-001: Admin login
**Status:** Approved · **Source:** DEC-069, DEC-156, DEC-167 (lockout duration reverted to 15 minutes), DEC-165 (session end on browser close), DEC-166 (login message for sub-minimum passwords), DEC-168 (reset ends other sessions)

- Staff log in with email and password at a separate admin address (`/admin`) on the same site (CR-013). The admin pages are hidden from search engines.
- Passwords are at least **10 characters**. Enforced when a password is set (invite or reset, FR-ADM-002). A password that is too short still returns the generic wrong-credentials message at login, never a separate "password too short" message (DEC-166).
- After **5 wrong passwords in a row**, the account is locked for **15 minutes**. (CR-014 briefly changed this to 5 minutes; CR-015 reverted it to 15 the same day. The merged P1-01 code, PR #11, uses 15 minutes.) The lockout message states the time to try again, in Sri Lanka time, rounded up to the minute (for example "Try again after 2:16 PM"), and is shown from the 5th wrong attempt.
- "Forgot password" emails a reset link that works once and expires after 1 hour.
- Completing a password reset, whether self-service ("Forgot password") or Owner-sent (FR-ADM-003), ends every other active session for that account immediately (DEC-168).
- A session ends after 8 hours with no activity, **or when the browser is closed, whichever comes first** (DEC-165). The session cookie is not persistent.

Acceptance criteria:
- Given a password of 9 characters, the system refuses it at set time and says the minimum is 10.
- Given a login attempt with a password under 10 characters, the system returns "Email or password is wrong", the same message as any other wrong credential.
- Given 5 wrong attempts, the 6th attempt within 15 minutes is refused even with the right password, and the message says when to try again.
- Given 8 concurrent wrong-password attempts arriving at the same moment, the account locks after exactly 5.
- Given an active session, closing the browser ends it; reopening the admin address requires logging in again even within the 8-hour window.
- Given an account has an active session on another device, completing a password reset for that account ends that other session immediately.

---

### FR-ADM-002: Adding a staff member by email invite
**Status:** Approved · **Source:** DEC-063, DEC-068, DEC-156, DEC-169 (Disable cancels an open invite), DEC-172 (replaced-link message)

1. The Owner opens **Settings → Staff → Add staff member** and enters name and email. The role is Store Manager.
2. The system emails an invite link. The link works once and expires after 48 hours.
3. The new person opens the link and sets their own password (FR-ADM-001 rules).
4. The account becomes **Active**.

Rules:
- The Owner never sees or sets the staff member's password.
- An email can belong to only one staff account.
- The Owner can **Resend invite** if the link expired. The old link stops working.
- Disabling the account (FR-ADM-003) cancels its open invite link immediately, even if it has not expired yet (DEC-169).
- An invite link that is no longer usable shows one of two distinct messages, depending on why (DEC-172): a link that **ran past its 48 hours** shows "This invite has expired"; a link that was **replaced by a newer one** (Resend invite, or the automatic resend on Re-enable, FR-ADM-003) shows "A newer invite was sent for this account" instead. Either way the old link does not work.

Acceptance criteria:
- Given an invite link was used once, opening it again shows "This link has already been used".
- Given a Store Manager opens the Staff page address directly, access is refused (01 §4).
- Given an invite link that ran past 48 hours without being replaced, opening it shows "This invite has expired".
- Given an invite link that was superseded by Resend invite or by Re-enable's automatic resend before it ran out, opening it shows "A newer invite was sent for this account", not the expired message.

---

### FR-ADM-003: Disabling and re-enabling staff
**Status:** Approved · **Source:** DEC-070, DEC-156, DEC-169 (Disable cancels open invite/reset links), DEC-170 (Re-enable auto-resends an invite)

- The Owner can **Disable** a Store Manager. They are logged out everywhere straight away and cannot log in.
- Disabling also cancels, straight away, any invite link that was still open for that account (FR-ADM-002) and any password-reset link that was still open for it (DEC-169). Neither can be used afterward even if it has not expired yet; opening it shows the "replaced" message from FR-ADM-002 (DEC-172).
- Accounts are never deleted, so order, price, stock and cancellation history keep showing who did what.
- A disabled account can be re-enabled by the Owner.
  - If the account had already set a password before being disabled, re-enabling simply restores access: the person logs in as before.
  - If the account was disabled before it ever completed its invite (it never set a password), re-enabling sends it a **fresh invite link** automatically, in the same action (DEC-170). The Owner does not need a separate Resend invite step. (Chosen over two other options: leaving it as plain Invited status and requiring a manual Resend click; or treating an unaccepted invite as something to be revoked rather than disabled/re-enabled at all.)

Acceptance criteria:
- Given a Store Manager with an active session is disabled, that session ends immediately and further requests are refused.
- Given a Store Manager has an unused invite link and is disabled before accepting it, opening that link afterward shows the "replaced" message, not "used" or a generic error.
- Given a disabled account never set a password, re-enabling it sends a new invite email without any further action from the Owner, and the Owner sees "Re-enabled. A new invite has been sent."
- Given a disabled account had already set a password, re-enabling it lets the person log in directly, with no invite email sent.

Operational note for handover: the system cannot know someone has left the shop. **The Owner must disable the account the same day.** (Also in `client-handover/staff-guide-notes.md` when that section is written.)

---

### FR-ADM-004: The Owner account
**Status:** Approved · **Source:** DEC-070, DEC-156, DEC-171 (seed re-invite rule)

- Exactly one Owner account, created by the developer at launch.
- It cannot be disabled or edited by a Store Manager.
- If the Owner loses access, they reset by email. If that fails, the developer restores access.

Build note (seed script, development use only): re-running the seed script sends the Owner a fresh invite only when the Owner account is still **Invited** (has never set a password) **and** its last invite link has already expired. It never re-invites an Owner who has already set a password, and never runs twice while a live invite link still works (DEC-171).

## 2. Home pages

### FR-ADM-005: Store Manager home (work page)
**Status:** Approved · **Source:** DEC-064, DEC-144, DEC-151

The Store Manager lands on a page showing the work to do. No revenue figures (FR-ROL-003).

| Section | Shows | Tapping it opens |
|---|---|---|
| To pack | Count of Paid orders, listed oldest first | Order list filtered to Paid |
| Ready to ship | Count of Packed orders | Order list filtered to Packed |
| **Item missing** | Paid or Packed orders flagged "Item missing" (FR-INV-004), with the variant and quantity | Order details, with Remove missing item and Cancel (FR-ORD-010, FR-ORD-007) |
| **Waiting for refund choice** | Orders where a missing item was removed and the customer's choice is not recorded yet, with the removal date. Orders with no choice after 3 days move to the top with the tag **"No reply, 3 days"** (worked out when the page loads, FR-ORD-010) | Order details, with Message on WhatsApp and Record choice |
| Cancellation requests | Count waiting for a decision | Request list |
| Exchanges | Count waiting for a decision, plus received items waiting for an outcome | Exchange list |
| Low stock | Variants at or below the threshold, for example "Black / M: 1 left" (FR-ADM-007) | Product's stock screen |
| Sold out with customers waiting | Sold-out variants with active back-in-stock sign-ups, for example "White / L: 4 waiting" (FR-MKT-005). Counts only, never email addresses | Product's stock screen |
| Recent orders | Last 10 orders: number, time, status | Order details |

---

### FR-ADM-006: Owner home (sales page)
**Status:** Approved · **Source:** DEC-062, DEC-064, DEC-067, DEC-156

The Owner lands on the sales page. The pending work is one tap away.

1. **Action cards row** at the top: the same counts as the Store Manager's work page (To pack, Ready to ship, Item missing, Waiting for refund choice, Cancellation requests, Exchanges, Low stock). Each card opens the work page or the filtered list.
2. **Sales summary:** today's revenue, this month's revenue, order count, top 5 best sellers this month.
3. **Needs attention** (Owner only):
   - **Refund due**: orders waiting for a money refund, with amount and method (PayHere full refund or bank transfer) (FR-ORD-007, FR-ORD-010, FR-PAY-009). Cleared when the Owner records the refund with its reference.
   - Payments that arrived after the hold expired (FR-PAY-007, handling open, OQ-023).
   - Payment amount mismatches (FR-PAY-004).
   - Chargebacks (FR-PAY-005).
4. **Cancellations by staff this week** (FR-ADM-009).

Revenue means the total paid on orders that reached Paid, minus cancelled orders and removed items, by the date they were paid. Store credit used counts as a discount, not revenue. Shop sales are not included (FR-INV-003).

Acceptance criteria:
- Given the Owner logs in, the first page shows the sales summary and the action cards.
- Given there are 4 Paid orders, the "To pack" card shows 4 and opens the list of those 4 orders.
- Given a Store Manager removed a missing item and the customer chose bank transfer, the Owner's Needs attention shows "Refund due: LKR 2,490, bank transfer" until the Owner records a transfer reference.

## 3. Settings and alerts

### FR-ADM-007: Low-stock threshold
**Status:** Approved · **Source:** DEC-065

- Starts at **3 units**. Both roles can change it in Settings.
- One number for the whole store.
- A variant with stock between 1 and the threshold shows under Low stock. A variant with 0 shows as sold out (under "Sold out with customers waiting" if anyone signed up).

Acceptance criteria:
- Given the threshold is 3, a variant with 3 units shows under Low stock and a variant with 4 units does not.

---

### FR-ADM-008: "Waiting too long" highlight
**Status:** Deferred (CR-001, DEC-071) · **Do not build in the launch version**

Removed from launch. To be built later only if the client asks for it. If it returns, the earlier agreed shape was: Paid orders not packed within a time limit (default 48 hours) are highlighted on "To pack", and only the Owner can change the limit (OQ-033 answer). (This is separate from the approved "No reply, 3 days" tag on refund choices.)

---

### FR-ADM-009: Cancellations by staff (weekly)
**Status:** Approved · **Source:** DEC-067

On the Owner's sales page: for the last 7 days, the number of cancelled orders and removed items per staff member, split into "customer requested" and "staff initiated", **with the reason** for each, and a link to the list.

---

### FR-ADM-010: Price change history
**Status:** Approved · **Source:** DEC-056, DEC-156

Every price change saves the product, old price, new price, who changed it and when. The Owner can view the history per product and as one list for the whole store.

## 4. Admin screens

**Status:** Approved (screen list). Behaviour lives in the linked modules.

| Screen | Purpose | Who | Behaviour defined in |
|---|---|---|---|
| Products | Create, edit, publish products and variants, upload photos, optional swatch colour per colour | Both | 02, DEC-155 |
| Categories | Create and rename categories | Both | FR-CAT-002 |
| Fits | Add and rename fit values | Both | FR-CAT-010 |
| Size charts | Upload a chart image per category, or per product | Both | FR-CAT-009 |
| Stock (per product) | View stock per variant, **Adjust stock** with a reason, waiting counts | Both | FR-INV-006, FR-MKT-005 |
| **Stock history** (separate page per product) | Read-only list of stock movements, filter by variant and reason. Reached by a link from the product's stock page, never shown inline | Both | FR-INV-002 |
| **Record shop sale** | Search, colour-by-size grid, several items per sale, one Save, undo for 10 minutes, clash warning | Both | FR-INV-003, FR-INV-004 |
| **Receive stock** | Same grid, adds a delivery in one Save | Both | FR-INV-007 |
| Orders | List (unpaid and expired hidden by default), filter by status, change status, enter or replace tracking | Both | 06, FR-PAY-005 |
| Order details actions | Mark Packed, Shipped (courier and tracking), Delivered; Replace tracking (Shipped); Cancel with reason (two "Returned undelivered" reasons on Shipped, return charge field); **Set "Item missing"**; **Remove missing item**; **Message on WhatsApp**; **Record refund choice** (store credit or bank transfer); Record money refund (Owner) | As per 01 §4 | FR-ORD-003, FR-ORD-004, FR-ORD-007, FR-ORD-010, FR-INV-004, FR-PAY-009 |
| Cancellation requests | Approve or decline | Both | FR-ORD-006 |
| Exchanges | Move exchange requests through their steps, "Yes, sellable / No, damaged" on Item received, swap takes stock | Both | 07, FR-INV-009, FR-INV-010 |
| Credit codes | View balances and history, void (Owner) | Both (void Owner only) | FR-CRD-007 |
| **Subscribers** | Newsletter list with consent history, CSV export, mark as unsubscribed. About one week after launch (CR-011) | **Owner only** | FR-MKT-006, FR-MKT-008, FR-MKT-009 |
| Sales | Sales summary, needs attention, weekly cancellations | **Owner only** | FR-ADM-006 |
| Staff | Add, disable, re-enable, reset | **Owner only** | FR-ADM-002 to FR-ADM-004 |
| Settings | Low-stock threshold, courier list (both roles); delivery fee categories, fees and district mapping (**Owner only**, placeholders seeded, DEC-152) | Mixed | FR-ADM-007, FR-ORD-004, FR-CHK-008 |

### FR-ADM-011: Admin on mobile
**Status:** Approved · **Source:** DEC-007, DEC-156

The admin is designed for desktop, but every task on the work page (packing, shipping with tracking, approving requests, recording shop sales, receiving and adjusting stock, removing missing items, Message on WhatsApp) must be possible on a phone screen 360 pixels wide without sideways scrolling, with tap targets of at least 44 x 44 px.

## 5. Open items

| ID | Question | Priority |
|---|---|---|
| OQ-052 | Can the Store Manager also make money refunds? Owner only until the client answers | Major |
| OQ-023 | Handling of late payments on the Needs attention card (FR-PAY-007) | Open, kept by Abdullah |
