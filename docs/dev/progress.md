# Status

Keep this under 30 lines. History lives in the PRs, not here.

| | |
|---|---|
| Phase now | P0, Milestone 0 done and restructured to one app (CR-013). **Waiting for Abdullah to approve the data model** before P1 is planned |
| Spec version | v0.30 |
| Last updated | 2026-12-05 |

## Questions for Abdullah
1. Data model (`docs/tech/data-model.md`): approve, or list changes. The schema freezes after approval. Abdullah reviews it after the CR-013 restructure.

## Answered (2026-12-05)
- Photos: storage adapter as planned; local disk in development; the production choice is made with the host (OQ-043).
- The first migration in M0: OK.
- `scripts/spec.sh 11:11`: fixed, it now matches `##` headings and deeper.
- Exchanges: one item per exchange request. Yes.
- Orders paid fully with credit store `paymentMethod = STORE_CREDIT`. Yes (FR-PAY-002 wording updated).

## Differences from the spec
- None.
