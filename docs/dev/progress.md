# Status

Keep this under 30 lines. History lives in the PRs, not here.

| | |
|---|---|
| Phase now | P0, Milestone 0 done. **Waiting for Abdullah to approve the data model** before P1 is planned |
| Spec version | v0.28 |
| Last updated | 2026-12-02 |

## Questions for Abdullah
1. Data model (`docs/tech/data-model.md`): approve, or list changes. The schema freezes after approval.
2. Photo storage with two apps: local disk only works if both apps share a machine. Choose shared object storage or a single server as part of OQ-043 (architecture §8.1).
3. Is it OK that M0 created the first migration? CLAUDE.md says to run `db:migrate` only in `schema` issues, but CI needs one.
4. `scripts/spec.sh 11:11` prints the whole of module 11 (the `# 11.` title matches). Should the script match `##` and deeper only?
5. Exchanges: one item per exchange request (FR-RET-001 example). Correct?
6. Orders paid fully with credit store `paymentMethod = STORE_CREDIT`. Is that OK (FR-PAY-002 names only payhere and koko)?

## Differences from the spec
- None in behaviour. The two-app layout (shop and admin) is a technical change requested by Abdullah on 2026-12-02. Requirements made harder by it are listed in `docs/tech/architecture.md` §8.
