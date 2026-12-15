title: p3a-02 Footer sign-up with consent record and spam limit (FR-MKT-007, FR-MKT-006)
labels: phase:p3a
---
**Goal:** A visitor can join the email list from the footer of any customer page, with consent saved and at most 10 sign-ups per hour per IP.

**Spec (v0.38):** `scripts/spec.sh FR-MKT-007 FR-MKT-006 DEC-108 DEC-186 11:5.7`

**Scope:**
- Core `subscribe(tx, { email, source, sourceRef? })` in `src/core/marketing/subscribe.ts`: one `Subscriber` per `emailLower`; a new or Unsubscribed email becomes Subscribed with a `ConsentEvent` (SUBSCRIBED, source, time); an already Subscribed email changes nothing (no new event). p3a-07 and P5 reuse it.
- Core email check `normaliseEmail()` / `isValidEmail()` in `src/core/marketing/email-address.ts` (no server-only code).
- Core `checkRateLimit(bucket, ip, { max: 10, windowMinutes: 60 })` in `src/core/rate-limit.ts`: writes a `RateLimitHit` with the IP hashed (`hashToken()`), refuses the 11th hit in the window. Buckets `footer-signup` and (later) `back-in-stock`.
- Core `footerSignUp(email, ip)`: validates, checks the limit, calls `subscribe()` with source FOOTER.
- Footer form in the slot from p3a-01: one email field (16 px, email keyboard) and a JOIN button; messages from FR-MKT-007 under the field; works without JavaScript (server action).
- Test helper `src/core/test/subscriber.ts`: `deleteTestSubscribers(emails)` (also their consent events) and `clearRateLimit(bucket)`.

**Not in scope:** the back-in-stock form (p3a-07), bottom sheet and Join line (P5), unsubscribe, subscriber screen and export (P9).

**Constraints:**
- Invariant 6: active choice only; every sign-up saved with time and source.
- DEC-108: an Unsubscribed email is subscribed again only by its own new sign-up (this form counts), with a new consent event.
- FR-MKT-007: the answer never reveals whether the email was already on the list. **No email is sent** (DEC-107).
- Rate limit counts by IP (the device has no id without cookies), stored only as a hash. Read the IP from `x-forwarded-for` (first value); nothing host-specific. **If no IP can be read, skip the limit and log a warning. Never use one shared fallback key** (DEC-186).
- During each check, delete `RateLimitHit` rows older than 24 hours (DEC-186).
- Invariant 9: input 16 px, tap target ≥ 44 px.

**Touches shared files:** creates `src/core/marketing/subscribe.ts`, `src/core/marketing/email-address.ts`, `src/core/rate-limit.ts`, `src/core/test/subscriber.ts`; changes the footer from p3a-01.

**Acceptance (tests named with these IDs):**
- [ ] FR-MKT-007: a valid email becomes Subscribed with source "Footer sign-up", the success message shows, no `EmailMessage` row is created
- [ ] FR-MKT-007: an already Subscribed email gets the same message and no new consent event
- [ ] FR-MKT-007: an invalid email shows "Enter a valid email address"
- [ ] FR-MKT-007: the 11th sign-up from one IP within an hour is refused
- [ ] FR-MKT-006: an Unsubscribed email signing up again becomes Subscribed with a second event; email case is ignored
- [ ] E2E: FR-MKT-007 the footer has exactly one input and one button; joining shows the success message

**Depends on:** p3a-01

**Human check:** none
