title: P1-02 Permission table, requireRole() and audit() (FR-ROL-001, FR-ROL-002)
labels: phase:P1,risk:high
---
**Goal:** Every admin action can check the role on the server and write an audit record in the same transaction, and refused attempts are logged.

**Spec (v0.30):** `scripts/spec.sh 01:4 01:5`. Design: `docs/tech/architecture.md` §3 (rows `requireRole`, `audit`), §4.

**Scope:**
- `src/core/auth/permissions.ts`: `PERMISSIONS`, the 01 §4 matrix as one table (one key per action row). Only rows marked Approved.
- `src/core/auth/require-role.ts`: `requireRole()` as architecture §3 describes: no session, expired or revoked session, disabled account, or wrong role is refused; a refusal by a logged-in staff member writes an `AuditLog` row with `outcome = DENIED`.
- `src/core/audit.ts`: `audit(tx, entry)` writes one `AuditLog` row inside the caller's transaction.
- Use `requireRole()` on the `/admin` home and the logout action from P1-01.
- A test-only admin action (or a unit test calling a guarded core function) proving a Store Manager is refused an Owner-only action.
- Update `docs/dev/codebase-map.md` (mark both helpers built).

**Not in scope:** the screens that use each permission (later phases). Staff actions (P1-04).

**Constraints:** Invariants 1 and 4. Owner only: money refunds, voiding credit codes, revenue, staff, delivery fees, subscribers. Store Manager money refunds are Open (OQ-052): set them to **Owner only**. "Send newsletters" is Deferred: leave it out of the table.

**Acceptance (tests named with these IDs):**
- [ ] FR-ROL-001: a Store Manager calling the void-credit-code permission check directly is refused and an `AuditLog` row with outcome DENIED is written
- [ ] FR-ROL-001: no session, a revoked session and a disabled account are all refused
- [ ] FR-ROL-001: every Owner-only row in 01 §4 refuses a Store Manager in `PERMISSIONS` (table-driven test)
- [ ] FR-ROL-002: `audit()` inside a transaction that rolls back leaves no `AuditLog` row; one that commits leaves exactly one with who and when

**Depends on:** P1-01

**Human check:** none
