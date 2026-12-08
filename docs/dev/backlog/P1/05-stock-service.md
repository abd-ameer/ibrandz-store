title: P1-05 Stock service and movements (FR-INV-001, FR-INV-002)
labels: phase:P1,risk:high
---
**Goal:** `applyStockMovement()` is the only way to change stock: a conditional update in a transaction that never goes below 0, with one movement record per change.

**Spec (v0.30):** `scripts/spec.sh FR-INV-001 FR-INV-002 NFR-TECH-001`. Design: `docs/tech/architecture.md` §3 (stock row), `docs/tech/data-model.md` §3.

**Scope:**
- `src/core/stock/apply-stock-movement.ts`: `applyStockMovement(tx, { variantId, change, reason, staffId, note?, shopSaleId?, orderId?, exchangeId?, holdId? })`. Decreases use one conditional `UPDATE ... WHERE stock >= n`; a failed decrease throws a typed "not enough stock" error. Writes `StockMovement` with `stockBefore` / `stockAfter`. Works inside the caller's transaction.
- Reason rules: `OTHER` needs a note; a change of 0 is allowed only for `DAMAGED_OR_LOST` (FR-INV-009 record); direction checks per the FR-INV-002 table.
- Concurrency tests on the docker Postgres (no mocks), with a variant fixture helper in `src/core/test/`.
- ESLint or a test guard that no code outside `src/core/stock` writes `Variant.stock`, if cheap to add.
- Update `docs/dev/codebase-map.md`.

**Not in scope:** stock screens and the history page (P3b). Holds (P1-06). Callers are responsible for `audit()`.

**Constraints:** Invariant 2. The FR-INV-002 reason list is marked Proposed but is the frozen `StockReason` enum in the approved schema: use it as is, no schema change. `staffId` null means "System".

**Acceptance (tests named with these IDs):**
- [ ] FR-INV-001: with stock 1, two concurrent decreases of 1 give exactly one success and stock 0, never -1 (real Postgres)
- [ ] FR-INV-001: many concurrent mixed increases and decreases end at the correct total with one movement each
- [ ] FR-INV-002: every successful call writes one movement with change, before, after, reason, who and link; a failed call writes none and leaves stock unchanged
- [ ] FR-INV-002: reason Other without a note is refused

**Depends on:** none

**Human check:** none
