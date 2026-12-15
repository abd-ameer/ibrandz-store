title: p3a-07 Notify me form and saved alerts (FR-MKT-001, FR-MKT-017, FR-MKT-006)
labels: phase:p3a
---
**Goal:** On a sold-out colour and size the customer leaves an email for a back-in-stock alert, optionally joining the email list, with no email sent.

**Spec (v0.38):** `scripts/spec.sh FR-MKT-001 FR-MKT-017 FR-MKT-006 DEC-186 11:6.9`

**Scope:**
- Core `createAlert({ email, variantId, joinNewsletter, ip })` in `src/core/marketing/alerts.ts`: checks the variant is enabled on a Published product, checks `checkRateLimit("back-in-stock", ip)`, saves an ACTIVE `Alert`; a second live alert for the same email and variant is not created (partial unique index) and returns the same success. With the box ticked it calls `subscribe()` with source BACK_IN_STOCK_FORM and a `sourceRef` naming product, colour and size, in the same transaction.
- The form (11 §6.9) behind the p3a-06 "Notify me when back in stock" button: email field, **unticked** "Also send me new drops and arrivals", Notify me button, success message "We'll email you when Black / M is back."
- Test helper `src/core/test/alert.ts`: `deleteTestAlerts(emails)`.

**Not in scope:** sending alerts, the 45-minute wait, expiry and cron routes (P9, CR-011), waiting counts on the work page (P7, FR-MKT-005).

**Constraints:**
- Invariant 6: checkbox never pre-ticked; consent saved with time and source.
- FR-MKT-001 rule 4: the box is always shown; ticking for an already Subscribed email changes nothing. DEC-108: an Unsubscribed email is subscribed again only when ticked.
- **No confirmation email** (FR-MKT-001, DEC-107).
- Invariant 7 / open-and-deferred: P9 sending is out; only save alerts and consent.
- Invariant 9: email keyboard, 16 px input, tap targets ≥ 44 px, error under the field.

**Touches shared files:** creates `src/core/marketing/alerts.ts`, `src/core/test/alert.ts`. Uses `subscribe()`, `checkRateLimit()`, `isValidEmail()`, `src/core/test/subscriber.ts` (p3a-02).

**Acceptance (tests named with these IDs):**
- [ ] FR-MKT-001: the form opens with the box unticked
- [ ] FR-MKT-001: unticked, the alert is saved for that exact variant, the email is not a Subscriber, no `EmailMessage` row
- [ ] FR-MKT-001: ticked, the alert is saved and the email is Subscribed with source "Back-in-stock form"
- [ ] FR-MKT-001: the same email and variant twice gives one live alert and the same message
- [ ] FR-MKT-001: the 11th sign-up from one IP within an hour is refused
- [ ] FR-MKT-017: the alert stores email, variant, created time and status Active
- [ ] E2E: FR-MKT-001 pick a sold-out size, submit the form, see "We'll email you when Black / M is back."

**Depends on:** p3a-02, p3a-06

**Human check:** none
