title: P1-06 Stock holds and the release-holds cron (FR-PAY-006, FR-INV-001)
labels: phase:P1,risk:high
---
**Goal:** Stock can be held for an order for 10 minutes, released, or converted, and expired holds are released by a cron route even if no one visits the site.

**Spec (v0.30):** `scripts/spec.sh FR-PAY-006 FR-INV-001`. Design: `docs/tech/architecture.md` §3 (Holds row), §6.

**Scope:**
- `src/core/holds/`: `createHolds(tx, orderId, lines)` (all-or-nothing, `applyStockMovement(ORDER_HOLD, -qty)` per line, `expiresAt` = order created + 10 minutes), `releaseHolds(tx, orderId)` (`HOLD_RELEASED, +qty`), `convertHolds(tx, orderId)` (no stock change), `releaseExpiredHolds(now)`. Each hold settles once: a second release or a release after convert changes nothing.
- `src/app/api/cron/release-holds/route.ts` (POST, `withCronSecret()`, thin) calling `releaseExpiredHolds()`.
- Test fixture for a minimal Order row so holds can be tested before P5.
- Update `docs/dev/codebase-map.md`.

**Not in scope:** setting the order to Expired and releasing credit holds (P5, P6: the route gets that logic then). Shop-sale clash warning (FR-INV-004, P3b). Late payments (FR-PAY-007, OQ-023 open, P5).

**Constraints:** Invariants 2 and 3. Stock moves only through `applyStockMovement()`. Releases must be idempotent under concurrent cron runs (conditional update on `Hold.status`), tested on real Postgres.

**Acceptance (tests named with these IDs):**
- [ ] FR-INV-001: two orders holding the last "Black / M" at the same moment: one gets the hold, the other is refused, stock ends at 0
- [ ] FR-PAY-006: a held unit is not available (stock reflects the hold)
- [ ] FR-PAY-006: 10 minutes after the order was created, the release-holds route releases the hold and the stock is back
- [ ] FR-PAY-006: two concurrent `releaseExpiredHolds()` runs add the stock back once; a converted hold is never released

**Depends on:** P1-03, P1-05

**Human check:** none
