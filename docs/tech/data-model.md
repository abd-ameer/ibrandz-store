# Data model

Status: **Approved by Abdullah on 2026-12-08.** The schema is frozen; any change needs its own issue labelled `schema`.
Source of truth: `prisma/schema.prisma`, where every model and field names the requirement it serves. This page explains the shape and the choices.

Conventions:

- **Money** is whole LKR in `Int` columns. There are no floats or decimals anywhere (CLAUDE.md 5).
- **Emails** are stored as entered (`email`) plus a lower-cased copy (`emailLower`) used for uniqueness and lookups (FR-MKT-006, FR-ADM-002).
- **Nothing staff did is hard-deleted.** Staff are disabled, variants switched off, products moved to Draft, and order lines marked removed, so history keeps working (FR-ADM-003, FR-CAT-006, FR-CAT-011, FR-ORD-010).
- **"Who"** is a `staffId` that is `null` when the system did it (FR-INV-002 "System").
- IDs are `cuid` strings. Order and product numbers are separate integer sequences.

## 1. Staff, sessions, audit

| Model | Key fields | Serves |
|---|---|---|
| `Staff` | `emailLower` unique, `role` (OWNER, STORE_MANAGER), `status` (INVITED, ACTIVE, DISABLED), `passwordHash`, `failedLoginCount`, `lockedUntil` | FR-ADM-001 to FR-ADM-004, FR-ROL-001. **Only one Owner** through a partial unique index (§9) |
| `StaffToken` | `kind` (INVITE 48 h, PASSWORD_RESET 1 h), `tokenHash`, `usedAt`, `revokedAt` | FR-ADM-001, FR-ADM-002 (single use; "Resend invite" revokes the old one) |
| `Session` | `tokenHash`, `lastSeenAt`, `revokedAt` | FR-ADM-001 (8 h idle), FR-ADM-003 (logged out everywhere) |
| `AuditLog` | `staffId?`, `action`, `entityType`, `entityId`, `outcome` (OK, DENIED), `before`, `after` | FR-ROL-002, FR-ROL-001 (refused attempts), FR-ADM-009 |

## 2. Catalog and FR-CAT-017 (options are data)

FR-CAT-017 asks for room for other product types without hard-wiring size and colour. **The schema has no `size` or `colour` columns.**

```text
OptionType (size, colour)  ─┐
                            │
Product ── ProductOption ───┘  which option types this product varies on, in order
               └── ProductOptionValue  this product's values: Black (swatch #141414), M, L ...
                       │         └── ProductPhoto  (photos hang off colour values, FR-CAT-008)
Variant ── VariantOptionValue ──┘     one row per option type: {Black, M}
OptionPreset (Tops, Waist) ── OptionPresetValue   fixed size lists, picked by Category (FR-CAT-019)
```

- At launch, two `OptionType` rows are seeded: `colour` (`hasPhotos`, `hasSwatch`) and `size`. A later product type, for example perfume, adds a `volume` row and the code for its admin form. Staff cannot add option types, which matches "development work, not something staff do".
- The SKU (FR-CAT-012) is built from `Category.code`, `Product.productNo` (4 digits) and each value's `code`, in `OptionType.position` order. That gives `TSH-0042-BLA-M`. It is stored on `Variant.sku`. A colour rename rewrites it only while `Product.publishedAt` is empty; from the first publish it never changes (DEC-180), so publishing sets `publishedAt` once and nothing clears it.
- Order lines keep an `options` JSON snapshot plus `optionsLabel` ("Black / M"), so orders don't depend on live catalog rows (FR-ORD-002).
- The cost: queries such as "sizes used by this category's published products" (FR-CAT-019 filter) join through option values instead of reading a column. That's fine at this catalog size.

| Model | Key fields | Serves |
|---|---|---|
| `Category` | `name`, `code` CHAR(3) unique, `sizePresetId`, `sizeChartKey?`, `sizeChartWidth?`, `sizeChartHeight?` (all set or none, CHECK) | FR-CAT-001 to FR-CAT-003, FR-CAT-009, FR-CAT-012, FR-CAT-019 |
| `Fit` | `nameLower` unique | FR-CAT-010 (seeded Slim, Regular) |
| `Product` | `productNo` (sequence), `price` Int > 0, `status` (DRAFT, PUBLISHED), `sizeChartKey?` with `sizeChartWidth?`, `sizeChartHeight?` (CHECK), `publishedAt` | FR-CAT-004, FR-CAT-005, FR-CAT-009, FR-CAT-011, FR-CAT-015 |
| `ProductOptionValue` | `label`, `code`, `swatchHex?`, `position` | FR-CAT-004, DEC-155 |
| `ProductPhoto` | `optionValueId` (colour), `storageKey`, `sizes` JSON, `position` | FR-CAT-008 (6 per colour is checked in code) |
| `Variant` | `sku` unique, `stock` Int with **CHECK ≥ 0**, `enabled` | FR-CAT-006, FR-CAT-012, FR-INV-001 |
| `PriceChange` | `oldPrice`, `newPrice`, `staffId`, time | FR-ADM-010 |

## 3. Inventory

| Model | Key fields | Serves |
|---|---|---|
| `StockMovement` | `change`, `stockBefore`, `stockAfter`, `reason` (the 12 FR-INV-002 reasons), `staffId?`, `note`, links (`shopSaleId`, `orderId`, `exchangeId`, `holdId`, `receiptId`, indexed) | FR-INV-002, FR-INV-009 (a change of 0 for "No, damaged") |
| `StockReceipt` | `staffId`, `createdAt`; one per Receive stock Save, its ID on every NEW_STOCK movement of the delivery | FR-INV-007 |
| `ShopSale`, `ShopSaleLine` | `undoneAt`, `undoneById`; line `clashChoice`, `clashOrderId`, `clashHoldId` | FR-INV-003, FR-INV-004 |
| `StoreSettings` | single row with `lowStockThreshold` (3) | FR-ADM-007 |

`Variant.stock` is **available to sell**: held and paid pieces are already taken off (FR-INV-001). It is written only by `applyStockMovement()`, which writes a `StockMovement` in the same transaction.

## 4. Delivery

| Model | Serves |
|---|---|
| `DeliveryFeeCategory` (`name`, `fee` Int), `District` (25 rows, one category each) | FR-CHK-008, FR-SHP-001. Seeded with the DEC-152 placeholders; Owner-only edits |
| `Courier` (`name`, `trackingUrlTemplate?`, `active`) | FR-ORD-004 |

## 5. Orders and payments

| Model | Key fields | Serves |
|---|---|---|
| `Order` | `number` (sequence from **100001**, shown as `IB-100001`), `status` (8 states), customer and address snapshot, `districtId`, money (`subtotal`, `discountAmount` = 0, `deliveryFee`, `creditApplied`, `total`, `cashDue`, `cashPaid`), `paymentMethod` (PAYHERE, STORE_CREDIT, KOKO), `payhereRef` unique, `paidAt`, `holdExpiresAt`, `accessTokenHash`, newsletter answer and source and time, `joinTokenHash`, `purchaseEventSentAt` (P9) | FR-ORD-001 to FR-ORD-003, FR-PAY-002, FR-PAY-004, FR-PAY-008, FR-CHK-015, FR-CHK-016, FR-ORD-009, FR-MKT-015 |
| `OrderLine` | snapshots (`productName`, `sku`, `options`, `optionsLabel`, `unitPrice`), `quantity`, `lineTotal`, `removedQuantity` | FR-ORD-002, FR-ORD-010 (never deleted) |
| `OrderLineRemoval` | `quantity`, `amount`, `cashAmount`, `creditReturned`, `staffId`, `createdAt` (drives "No reply, 3 days"), `refundChoice?` (null = waiting), `creditCodeId?`, `refundId?` | FR-ORD-010, FR-CRD-006 |
| `OrderStatusEvent` | from, to, `staffId?`, time | FR-ORD-002, FR-ORD-003 |
| `Shipment` | courier, `trackingNumber`, `replacedAt` (re-delivery keeps the old row) | FR-ORD-004, DEC-148 |
| `Hold` | `variantId`, `quantity`, `status` (HELD, CONVERTED, RELEASED), `expiresAt`, `soldInShopAt` | FR-PAY-006, FR-INV-004 |
| `PaymentNotification` | raw fields, `signatureValid`, `outcome` (APPLIED, DUPLICATE, LATE, AMOUNT_MISMATCH, BAD_SIGNATURE, NO_ORDER) | FR-PAY-004, FR-PAY-007, FR-PAY-008 |
| `AttentionItem` | `kind` (LATE_PAYMENT, AMOUNT_MISMATCH, CHARGEBACK), `resolvedAt` | FR-ADM-006, FR-PAY-005, FR-PAY-007 |
| `MissingItemFlag` | `variantId`, `quantity`, `source` (SHOP_SALE_CLASH, HELD_PIECE_SOLD, MANUAL), `resolvedAt` | FR-ORD-002 "Item missing", FR-INV-004, FR-INV-005 |
| `Refund` | `status` (DUE = the "Refund due" flag, RECORDED), `amountDue`, `methodDue` and `method` (PAYHERE_FULL, BANK_TRANSFER), `amount`, `reference`, `refundedOn`, `recordedById`, `exchangeId?`. **No bank-detail fields, ever** | FR-PAY-009, FR-ORD-007, FR-ORD-010, FR-RET-004 |
| `CancellationRequest` | `status` (PENDING, APPROVED, DECLINED, AUTO_DECLINED) | FR-ORD-006 |
| `Cancellation` | `reasonType` (4 types), `reason` (12 reasons), `returnCharge`, `staffId` | FR-ORD-007, FR-ADM-009 |
| `EmailMessage` | `dedupeKey` unique, `status`, `attempts`, `nextAttempt` | FR-ORD-008, FR-PAY-008 (no second email) |

The order flags in FR-ORD-002 come from these records:

- **Item missing** is an open `MissingItemFlag`.
- **Refund due** is a `Refund` with status DUE.
- **Waiting for customer's refund choice** is an `OrderLineRemoval` with a null `refundChoice`.

So each flag has its own history, and nothing can leave a flag set by mistake.

## 6. Store credit

| Model | Key fields | Serves |
|---|---|---|
| `CreditCode` | `code` unique (stored upper-case), `initialAmount`, `balance` with **CHECK ≥ 0**, `expiresAt` (3 months), `source`, `sourceOrderId?`, `exchangeId?`, `voidedAt`, `voidedById` | FR-CRD-001, FR-CRD-002, FR-CRD-004, FR-CRD-007 |
| `CreditUse` | `orderId` **unique** (one code per order), `amount`, `returned`, `status` (HELD, TAKEN, RELEASED) | FR-CRD-003, FR-CRD-005, FR-CRD-006 |

`balance` is the amount available now. A hold subtracts from it straight away (a conditional update), so two checkouts cannot spend the same balance. A release adds it back. Restoring credit after a cancellation adds to the same code and leaves `expiresAt` unchanged (FR-CRD-006).

## 7. Exchanges

`Exchange`: `orderId`, `orderLineId`, `quantity`, `channel` (EMAIL, WHATSAPP, PHONE, SHOP), `status` (the six FR-RET-001 steps), `declineReason`, `itemSellable`, `outcome` (SIZE_SWAP, STORE_CREDIT), `wantedVariantId`, courier and tracking. It serves FR-RET-001, FR-RET-003, FR-RET-004, FR-INV-009 and FR-INV-010. An order can have several exchanges. Wrong or damaged items sent by the shop get a `Refund` linked to the exchange.

## 8. Marketing (saved at launch, used in P9)

| Model | Key fields | Serves |
|---|---|---|
| `Alert` | `email`, `emailLower`, `variantId`, `status` (ACTIVE, DUE, SENT, EXPIRED, STOPPED), `dueAt`, `closedAt`. One live alert per email and variant (§9) | FR-MKT-001, FR-MKT-005, FR-MKT-017, P9 FR-MKT-002/003 |
| `Subscriber` | `emailLower` unique, `status` (SUBSCRIBED, UNSUBSCRIBED), `unsubscribeTokenHash` | FR-MKT-006, FR-MKT-008 |
| `ConsentEvent` | `action`, `source` (6 sources), `sourceRef`, `staffId?`, time. Append-only | FR-MKT-006 (history kept after unsubscribe) |
| `RateLimitHit` | `bucket`, `keyHash` (hashed IP), time | FR-MKT-001 rule 6, FR-MKT-007 |
| `Order.purchaseEventSentAt` | Set once with a conditional update | FR-MKT-015 |

The cookie consent choice (FR-MKT-012) stays in the visitor's browser. Nothing about it is stored on the server.

## 9. Constraints added by hand in the first migration

Prisma cannot express these, so they are at the end of `prisma/migrations/*_init/migration.sql`:

| Constraint | Serves |
|---|---|
| `CHECK (stock >= 0)` on `Variant` | FR-INV-001 (checked: a raw `UPDATE` to -1 is refused) |
| `CHECK (balance >= 0)` on `CreditCode` | FR-CRD-005 |
| `CHECK (price > 0)` on `Product`; non-negative money on `Order`; line quantities sane; hold quantity > 0 | FR-CAT-004, CLAUDE.md 5 |
| Partial unique index: one `Staff` with role OWNER | FR-ADM-004 |
| Partial unique index: one ACTIVE/DUE `Alert` per (`emailLower`, `variantId`) | FR-MKT-001 rule 5 |
| `Order_number_seq` restarts at 100001 | FR-ORD-001 |

## 10. Not modelled, or modelled only partly

| Item | Why |
|---|---|
| FR-PAY-007 late payment *handling* | OQ-023 is open. Only the log (`PaymentNotification.outcome = LATE`), the kept reference and an `AttentionItem` are modelled, as the spec allows |
| Koko orders (FR-PAY-011) | Only the `KOKO` value in `PaymentMethod`, so adding Koko later needs no enum migration. No Koko fields until it is specified |
| Retention: when closed alerts or old consent rows are deleted | NFR-PARK-002 is parked. The schema allows deletion later; there is no retention field |
| Weight-based delivery fees | Not a requirement (FR-CHK-008, OQ-002) |
| Several items per exchange request | FR-RET-001 shows one item per request ("two items exchanged separately"). One line per `Exchange` |
| Email changes per staff member | Not in the spec. `emailLower` is unique and editable later without a schema change |
| Discounts and coupons | Only `Order.discountAmount` = 0 (DEC-022) |
| Cookie consent and the cart | Kept in the browser (FR-MKT-012, FR-CHK-001), so there are no tables |
