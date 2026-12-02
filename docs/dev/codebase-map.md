# Codebase map

Read this before searching the code. Keep it under 60 lines. M0 fills it in; every PR that adds a shared route, helper or module updates it.

## Folders
(M0 fills this in)

## Shared helpers (always use these, never re-implement)
| Helper | File | What it does | Spec |
|---|---|---|---|
| `requireRole()` | | Server-side role check | FR-ROL-001 |
| `audit()` | | Writes the audit log | FR-ROL-002 |
| `applyStockMovement()` | | The only way to change stock | FR-INV-001, FR-INV-002 |
| Email adapter | | Sends email (Mailpit locally) | FR-ORD-008 |
| Storage adapter | | Saves product photos | NFR-PERF-003 |

## Routes
| Route | What | Who |
|---|---|---|

## Cron routes (also listed in `scripts/dev-cron.sh`)
| Route | What | How often |
|---|---|---|

## Test helpers
(M0 fills this in)
