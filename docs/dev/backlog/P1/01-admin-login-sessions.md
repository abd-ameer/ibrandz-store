title: P1-01 Admin login, sessions and lockout (FR-ADM-001)
labels: phase:P1,risk:high
---
**Goal:** Staff can log in at `/admin/login` with email and password, stay logged in until 8 hours of inactivity, and log out.

**Spec (v0.30):** `scripts/spec.sh FR-ADM-001 FR-ADM-004 11:6.7 11:6.11`. Design: `docs/tech/architecture.md` §4 (session cookie), §9 (security basics), §7 (scrypt).

**Scope:**
- `src/core/auth/`: password hashing (`node:crypto` scrypt), the 10-character minimum check, login (failed-attempt count, 5-minute lock after 5 wrong in a row (DEC-164, CR-014), reset count on success), session create, read (8 h idle, `lastSeenAt` refresh), revoke on logout. Only token hashes are stored (`Session.tokenHash`).
- Session cookie exactly as architecture §4 (`__Host-ibz_admin`, HttpOnly, Secure, SameSite=Strict).
- `src/app/admin/login/`: login page and server action (thin, calls core). Lockout message says when to try again. A generic "Email or password is wrong" for unknown email and wrong password alike.
- Disabled and Invited accounts cannot log in.
- `/admin` home placeholder (replaced in P7): shows the staff name and role and a Log out button; with no valid session it redirects to `/admin/login`. This redirect is for usability only; the real check is `requireRole()` (P1-02).
- Test fixture in `src/core/test/` to create an Active staff member with a known password (later issues reuse it).
- Update `docs/dev/codebase-map.md` (auth helpers, `/admin/login` route).

**Not in scope:** `requireRole()` and the permission table (P1-02). Forgot password, invites, disable, Owner seed (P1-04).

**Constraints:** Invariant 1: no auth in `proxy.ts`/middleware (architecture §4). Admin is never cached and stays noindex. Form inputs 16 px, admin must work at 360 px. Nothing host-specific.

**Acceptance (tests named with these IDs):**
- [ ] FR-ADM-001: a 9-character password is refused with a message that the minimum is 10
- [ ] FR-ADM-001: after 5 wrong attempts, the 6th within 5 minutes is refused even with the right password, and the message says when to try again
- [ ] FR-ADM-001: after 5 minutes the right password works and the count resets
- [ ] FR-ADM-001: a session unused for 8 hours is refused; activity within 8 hours keeps it alive
- [ ] FR-ADM-001: logout revokes the session; a Disabled or Invited account cannot log in
- [ ] E2E: FR-ADM-001 log in, see the admin home, log out, land on the login page

**Depends on:** none

**Human check:** log in and out at http://localhost:3000/admin on laptop and on a 360 px window.
