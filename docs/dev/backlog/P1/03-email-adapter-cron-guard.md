title: P1-03 Email adapter, outbox retry and cron guard (FR-ORD-008, NFR-TECH-001)
labels: phase:P1
---
**Goal:** Any core helper can queue an email that is sent once, retried on failure, and shows in Mailpit locally; cron routes are protected by `CRON_SECRET`.

**Spec (v0.30):** `scripts/spec.sh FR-ORD-008 NFR-TECH-001`. Design: `docs/tech/architecture.md` §3 (rows Email adapter, `withCronSecret`), §6 (cron table).

**Scope:**
- `src/core/email/`: `sendEmail({ dedupeKey, kind, to, subject, html, text, orderId? })` writes an `EmailMessage` (unique `dedupeKey`, so a repeat is a no-op) and tries to send through an SMTP transport (Mailpit locally). A failure leaves the row queued with `lastError` and a later `nextAttempt`; it never throws to the caller.
- `retryEmails()`: resends due rows with backoff, gives up after 5 tries (status failed, logged).
- `src/core/cron/guard.ts`: `withCronSecret(handler)`: missing or wrong `Authorization: Bearer <CRON_SECRET>` gets 401, constant-time compare.
- `src/app/api/cron/retry-emails/route.ts` (POST, thin). Already listed in `scripts/dev-cron.sh`.
- One plain base email layout (text wordmark "I-BRANDZ", DES-103) that later templates reuse.
- SMTP settings through `env()`; update `.env.example` if one exists, never `.env.local`.
- Update `docs/dev/codebase-map.md`.

**Not in scope:** the actual order and staff email templates (P1-04, P5, P6). A real email service (OQ-043 open): SMTP only, nothing host-specific.

**Constraints:** Invariant 10. An email failure never affects the caller's transaction or the order (FR-ORD-008 rule).

**Acceptance (tests named with these IDs):**
- [ ] FR-ORD-008: calling `sendEmail()` twice with the same `dedupeKey` stores and sends one email
- [ ] FR-ORD-008: when the transport fails, the caller succeeds, the row stays queued, and `retryEmails()` sends it later; after 5 failures it stops and is marked failed
- [ ] NFR-TECH-001: a cron route without or with a wrong secret returns 401 and does nothing; with the right secret it runs

**Depends on:** none

**Human check:** with `docker compose up -d` and `scripts/dev-cron.sh` running, a test email appears in Mailpit at http://localhost:8025.
