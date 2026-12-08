title: P1-04 Staff invites, disable, password reset and Owner seed (FR-ADM-002, FR-ADM-003, FR-ADM-004, FR-ADM-001)
labels: phase:P1,risk:high
---
**Goal:** The Owner manages Store Managers from Settings → Staff, anyone can reset a forgotten password by email, and the seed creates the one Owner account.

**Spec (v0.30):** `scripts/spec.sh 08:1 01:4 11:6.7 11:6.11`. Design: `docs/tech/architecture.md` §4.

**Scope:**
- `src/core/auth/`: invite (create Invited Store Manager, `StaffToken` INVITE 48 h, email via `sendEmail()`), resend invite (revokes the old token), accept invite (set password with FR-ADM-001 rules, become Active), disable (revoke all sessions), re-enable, forgot password and reset (`StaffToken` PASSWORD_RESET 1 h, single use). Tokens stored as hashes only. Each staff change goes through `requireRole()` and `audit()`.
- Admin pages: Settings → Staff (list with status, Add staff member, Resend invite, Disable, Re-enable, Send password reset), invite accept page, Forgot password and reset pages. Owner only.
- "This link has already been used" and an expired-link message.
- Forgot password never reveals whether an email has an account.
- `prisma/seed.ts`: create the Owner from `SEED_OWNER_EMAIL` / `SEED_OWNER_NAME` as Invited (idempotent, never a second Owner) and queue the invite email, so the developer sets the password from Mailpit or the real inbox.
- Update `docs/dev/codebase-map.md` (new admin routes).

**Not in scope:** changing a staff member's email (not in the spec). Staff page link in admin navigation beyond a plain link (admin home layout is P7).

**Constraints:** Invariants 1 and 4 (staff changes are audited). The Owner never sees or sets a staff password. Only one Owner (partial unique index); the Owner cannot be disabled or edited by a Store Manager. Emails only through the email adapter.

**Acceptance (tests named with these IDs):**
- [ ] FR-ADM-002: an invite link used once shows "This link has already been used" when opened again
- [ ] FR-ADM-002: a Store Manager opening the Staff page address directly is refused
- [ ] FR-ADM-002: Resend invite makes the old link stop working; an email can belong to only one staff account
- [ ] FR-ADM-003: disabling a Store Manager ends all their sessions at once and blocks login; re-enabling lets them log in again
- [ ] FR-ADM-004: the seed run twice creates one Owner; the Owner cannot be disabled
- [ ] FR-ADM-001: a reset link works once and stops working after 1 hour
- [ ] E2E: FR-ADM-002 Owner invites a Store Manager, the invite email reaches Mailpit, the new person sets a password and logs in

**Depends on:** P1-02, P1-03

**Human check:** run the seed with your own email, set the Owner password from the invite, invite a second address and disable it.
