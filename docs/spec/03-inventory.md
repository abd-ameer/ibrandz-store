# 03. Inventory

| | |
|---|---|
| **Module status** | Draft. Discovery round 1 done on 2026-11-30, main rules **Approved**. Detail sub-rules marked *(Proposed)*. Not Implementation Ready until the Proposed items below are approved |
| **Last updated** | 2026-12-16 (P3 close-out: low-stock lists show Published products only, DEC-196); 2026-12-16 (P3B-07 build review: a hold marked "Already sold in shop" is never released back to stock, DEC-190, CR-020); 2026-12-15 (P3b planning: clash only with Paid orders and live holds, newest loses the piece, CR-019, DEC-187; Undo rules DEC-188; Draft products in staff search DEC-189); 2026-12-15 (p2-06 build review: colour and size combinations with no row are switched off, DEC-183; import details DEC-184); 2026-12-15 (FR-INV-011 import row checks approved, DEC-175 to DEC-177); 2026-11-30 |
| **Depends on** | [02-product-catalog.md](02-product-catalog.md) (variants, SKUs), [05-payments.md](05-payments.md) (10-minute hold, FR-PAY-006), [06-orders.md](06-orders.md) (statuses, cancellations), [07-shipping-returns.md](07-shipping-returns.md) (exchanges) |
| **Used by** | 04-cart-checkout (stock checks), 08-admin (stock screens, work page), 10-marketing-notifications (back-in-stock alerts) |
| **Decisions** | DEC-017, DEC-018, DEC-044, DEC-065, DEC-121, DEC-130, DEC-143 to DEC-151, DEC-175 to DEC-177, DEC-183, DEC-184, DEC-187 to DEC-190, DEC-196, CR-009, CR-019, CR-020 |

## 1. What this module covers

How stock is counted, how it goes down and up, how staff record shop sales and deliveries, what the system changes by itself, and how the client's first stock is loaded. How stock is **shown** to customers is in 02 (FR-CAT-007, FR-CAT-018). Who may do what is in the permission matrix (01 §4): both the Owner and the Store Manager can do everything in this module.

The staff-facing explanation of these rules (for training the client) is kept separately in `client-handover/staff-guide-notes.md`. Developers do not need it.

## 2. Key terms

| Term | Meaning |
|---|---|
| Stock | The number of pieces of one variant (colour and size) that can still be sold. One number shared by the shop and the website (DEC-121) |
| Stock movement | One recorded change to a variant's stock: how much, why, who, when |
| Shop sale | A sale made in the physical shop, recorded by staff (FR-INV-003) |
| Hold | Stock taken off for up to 10 minutes while a customer pays on PayHere (FR-PAY-006) |
| Clash | A shop sale for a piece the system has already given to an online order or hold (FR-INV-004) |

## 3. Requirements

---

### FR-INV-001: One stock count per variant, never below zero
**Status:** Approved · **Source:** DEC-017, DEC-121

- Each variant has one stock number. The shop and the website use the same number.
- The stock number is what is **available to sell**: pieces held for PayHere payments and pieces in paid orders are already taken off (FR-PAY-006).
- Stock can never go below 0. Every decrease uses one conditional database update ("reduce by N only if stock is at least N") inside a transaction (NFR-TECH-001).

Acceptance criteria:
- Given Black / M has stock 1 and two checkouts reach PayHere at the same moment, only one gets the hold, and stock ends at 0, not -1.

---

### FR-INV-002: Every change is a stock movement
**Status:** Approved (DEC-146), fields Proposed · **Source:** DEC-146, FR-ROL-002

Every change to stock, by staff or by the system, saves a movement record. Stock is never changed without one.

| Field | Example |
|---|---|
| Variant (SKU) | TSH-0042-BLA-M |
| Change | -2 |
| Stock before and after | 4 → 2 |
| Reason | Shop sale |
| Who | Store Manager name, or "System" |
| When | 2026-12-11 14:03 |
| Link | Shop sale ID, order number or exchange ID, when there is one |
| Note | Free text, required only for reason "Other" |

Reasons *(Proposed list, fixed in code)*:

| Reason | Set by | Direction |
|---|---|---|
| Shop sale | Staff (FR-INV-003) | Down |
| Shop sale undone | Staff (FR-INV-003) | Up |
| New stock arrived | Staff (FR-INV-006, FR-INV-007) | Up |
| Stock count correction | Staff (FR-INV-006) | Up or down |
| Damaged or lost | Staff (FR-INV-006, FR-INV-009) | Down |
| Returned item back in stock | Staff (FR-INV-006, FR-INV-009) | Up |
| Exchange replacement | System (FR-INV-010) | Down |
| Online order (hold) | System (FR-PAY-006) | Down |
| Hold released (payment failed or expired) | System | Up |
| Order cancelled before shipping | System (FR-INV-008) | Up |
| Initial import | Developer script (FR-INV-011) | Up |
| Other | Staff, note required | Up or down |

- **Stock history page** (approved 2026-11-30): the Owner and Store Manager can open a product's stock history on **its own separate page**, reached by a "Stock history" link from the product's stock page. It lists movements newest first and can be filtered by variant and reason. The history is **not** shown inline on the stock page or the work page, so everyday screens stay uncluttered. Read only.

---

### FR-INV-003: Record shop sale screen
**Status:** Approved · **Source:** DEC-143, DEC-188, DEC-189

A screen in the admin for recording sales made in the physical shop. Desktop-first like the rest of the admin, and fully usable on a phone (DEC-007).

Flow:
1. Staff type part of a product name or SKU. Matching products appear after 2 characters. Draft products are included, because imported products start as Drafts but are already on the shelf (DEC-189). The same applies to Receive stock (FR-INV-007).
2. Choosing a product shows a **grid of its colours (rows) and sizes (columns)** with the current stock in each box. Switched-off combinations show as "-".
3. Tapping a box adds 1 of that variant to the current sale. Tapping again adds another. The quantity can also be typed.
4. Staff can add variants of other products to the same sale.
5. The sale list shows each line with - and + buttons and a remove option.
6. **Save sale** saves the whole sale in one transaction: one stock movement per line, reason "Shop sale", all linked to one shop sale ID.

Rules:
- A line's quantity cannot be more than the box's stock unless staff go through the clash choice (FR-INV-004).
- **Undo:** a saved sale can be undone, which puts the stock back with reason "Shop sale undone". Undo is available for **10 minutes** after saving, and only to the person who saved it or the Owner (approved 2026-11-30). **Any** sale still inside its 10 minutes can be undone, not only the very latest one; the Owner sees a "Last 10 minutes" list of everyone's sales (DEC-188). After that, corrections go through Adjust stock (FR-INV-006).
- **Undo of a line that went through the clash choice** "Already sold in shop" (FR-INV-004, DEC-188): the piece is back, so it belongs to the online order again. If that order's "Item missing" flag is still open, Undo clears the flag and stock does not change (for a hold, the mark on the hold is cleared). If staff already handled it (removed the item or cancelled the order), Undo puts the stock back (+1, "Shop sale undone").
- Shop sales record **no price, payment or customer**. They only change stock. The shop's own till or book keeps the money side. This is not a point-of-sale system (approved 2026-11-30).
- Shop sales do not appear in the website's sales reports (FR-ADM-006) (approved 2026-11-30).
- Barcode scanning is **not** included (DEC-143). It can be offered later on request.

Acceptance criteria:
- Given Black / M has stock 4, when staff add Black / M twice and Slim Chino Navy / 32 once and tap Save sale, Black / M becomes 2, Navy / 32 goes down by 1, and two movement records (-2 and -1) with reason "Shop sale" share one shop sale ID.
- Given the sale was saved 3 minutes ago, when the same staff member taps Undo, both variants go back to their earlier stock with reason "Shop sale undone".
- Given a staff member saved sale A and then sale B within 10 minutes, they can still undo sale A.
- Given a sale line chose "Already sold in shop" against order IB-100023 and its "Item missing" flag is still open, when the sale is undone, the flag is cleared and stock does not change.
- Given a 375 px wide phone, the whole flow works without sideways scrolling and every tap target is at least 44 x 44 px.

---

### FR-INV-004: Clash with an online order
**Status:** Approved (changed by CR-019) · **Source:** DEC-144, DEC-187, CR-019

When a shop sale line asks for more pieces than the stock shows, the system checks whether the missing pieces belong to an online order that is not yet packed.

- If they belong to a **Paid** order (not yet packed), the screen shows: *"Black / M was sold online (order IB-100023, not packed yet). Keep this piece for that order?"* with two buttons:

| Button | Result |
|---|---|
| **Keep for online order** | That line is not saved. The rest of the sale can still be saved |
| **Already sold in shop** | The line is saved. Stock stays at 0 (FR-INV-001). Order IB-100023 gets an **"Item missing"** flag on the work page, naming the variant and quantity |

- (Approved 2026-11-30) If the piece is only **held** for a customer who is paying right now (FR-PAY-006), the message says *"A customer is paying for this online right now (up to 10 minutes)"* with the same two buttons. Choosing "Already sold in shop" marks the hold: if that payment succeeds, the new Paid order gets the "Item missing" flag straight away. If that payment instead fails, is cancelled, or the hold expires, the marked unit is **not** released back to stock (FR-PAY-006, DEC-190, CR-020), since the piece already left the shelf.
- **Only Paid orders and live holds count (CR-019, DEC-187).** A Packed order's piece is already sealed in a parcel, so it cannot be the one on the shelf; a clash with a Packed order is treated as "no order" below.
- **When several Paid orders or holds could own the piece, the newest loses it** (DEC-187): live holds first (newest first), then Paid orders (newest first), because older orders are packed first. The message names each order or hold that loses a piece, and each gets its own "Item missing" flag or hold mark.
- If the extra pieces belong to no order or hold, the stock simply is not there. The screen says *"Only 2 in stock"* and the line is capped. Staff use Adjust stock if the count is wrong.
- The same "Item missing" flag can be set by hand on any Paid or Packed order (for example when a piece cannot be found while packing) (approved 2026-11-30).

Acceptance criteria:
- Given Black / M has stock 0 because of Paid order IB-100023, when staff add Black / M to a shop sale, the clash message names IB-100023.
- Given staff choose "Already sold in shop", IB-100023 shows "Item missing: Black / M x1" on the work page and stock stays 0.
- Given staff choose "Keep for online order", the line is removed from the sale and nothing changes.
- Given Black / M has stock 0 because of Paid orders IB-100020 (older) and IB-100023 (newer), when staff sell one Black / M in the shop, the message names IB-100023 only.
- Given Black / M has stock 0 because of a Packed order only, the screen says "Only 0 in stock" and no order is named.

---

### FR-INV-005: Order with a missing item
**Status:** Approved · **Source:** DEC-145, DEC-151, DEC-135

When an order is flagged "Item missing" (FR-INV-004), staff deal with it in one of two ways. There is no swap step (DEC-145).

| Situation | Action | Rules |
|---|---|---|
| **Some** items are missing | **Remove missing item** (partial cancellation) | FR-ORD-010. The rest of the order is packed and shipped as normal |
| **Every** item is missing | Cancel the whole order with reason **"Out of stock"** | FR-ORD-007: money refund through PayHere, "Refund due" for the Owner |

In both cases stock **does not change** (FR-INV-008), because the piece is already gone.

---

### FR-INV-006: Adjust stock
**Status:** Approved · **Source:** DEC-146

On each product's stock page, staff can change any variant's stock:
- with - and + buttons, or by typing the new number;
- they **must pick a reason** from FR-INV-002 (staff reasons only). "Other" needs a note.
- A decrease is refused if it would go below 0.

Acceptance criteria:
- Given staff change White / L from 5 to 3 without picking a reason, the change is not saved and the reason field shows "Choose a reason".
- Given staff save it with reason "Damaged or lost", a movement of -2 is saved with their name.

---

### FR-INV-007: Receive stock screen
**Status:** Approved · **Source:** DEC-146

Same search and colour-by-size grid as FR-INV-003, but it **adds** stock. For entering a delivery of several products at once.

- Staff add quantities per variant across any number of products, then tap **Save** once. Reason "New stock arrived" for every line, linked to one receipt ID.
- *(Proposed)* An optional note for the whole receipt (for example "Supplier delivery 12 Dec").
- Any increase from 0 triggers back-in-stock alerts (DEC-110, FR-MKT-002) as usual.
- Built from the same component as FR-INV-003 *(Claude rec., to keep the build small)*.

Acceptance criteria:
- Given White / M has stock 0 and 3 people waiting, when staff receive 5 White / M and save, stock becomes 5, one movement "New stock arrived" is saved, and the 3 alerts become due.

---

### FR-INV-008: Automatic stock changes on cancellation
**Status:** Approved · **Source:** DEC-147, CR-009

| Order cancelled with... | Stock |
|---|---|
| Any reason **before shipping**, except "Out of stock" (customer asked, price error, delivery delay, other shop reason) | Goes back up automatically. Reason "Order cancelled before shipping" |
| Reason **"Out of stock"** | No change |
| Reason **"Returned undelivered"** (after shipping, CR-009) | Staff answer the question in FR-INV-009 |

Acceptance criteria:
- Given a Paid order for 2 x Black / M is cancelled with "Customer asked", Black / M goes up by 2.
- Given it is cancelled with "Out of stock", Black / M does not change.

This replaces the line "stock goes back automatically" in FR-ORD-006 and FR-ORD-007 (CR-009).

---

### FR-INV-009: Items that come back
**Status:** Approved · **Source:** DEC-147

When staff record that a piece has physically come back to the shop (an exchange return marked "Item received", FR-RET-001, or a parcel cancelled as "Returned undelivered", FR-ORD-003), the system asks once per piece:

> **Put back in stock?**   **Yes, sellable**   /   **No, damaged**

- Yes: stock +1, reason "Returned item back in stock".
- No: no stock change, a movement of 0 with reason "Damaged or lost" is saved for the record.
- The button wording is exactly "Yes, sellable" and "No, damaged" (DEC-147).
- The question is not asked when a returned parcel is **re-delivered** (FR-ORD-003, CR-009), since the same piece goes out again.

---

### FR-INV-010: Exchange size swap takes stock automatically
**Status:** Approved · **Source:** DEC-149

When staff record a size swap as the outcome of an exchange (FR-RET-004), the replacement variant's stock goes down by 1 straight away, reason "Exchange replacement", linked to the exchange ID.

- Only variants of the same product with stock of at least 1 are offered for the swap.
- If the wanted size has no stock, the swap cannot be chosen and the outcome is store credit (DEC-048).

Acceptance criteria:
- Given a swap to Black / L with stock 2, when staff save the swap, Black / L becomes 1 with reason "Exchange replacement".
- Given Black / L has stock 0, Black / L is not offered as a swap size.

---

### FR-INV-011: Loading the client's first stock
**Status:** Approved (DEC-150; row checks DEC-175 to DEC-177; DEC-183, DEC-184) · **Source:** DEC-130, DEC-150, DEC-175, DEC-176, DEC-177, DEC-183, DEC-184, OQ-048

- The developer loads the client's Excel sheet **once before launch** with an import script. There is **no import button in the admin** at launch.
- The script creates products, colours, sizes and stock, gives every variant an automatic SKU (FR-CAT-012), and saves movements with reason "Initial import".
- All imported products are saved as **Draft** (FR-CAT-011). Staff add photos and size charts, then publish.
- The script can be run again on a clean database if the sheet has mistakes. It must report every row it could not load and why (unknown category, missing price, size not in the size list, duplicate row).
- **Design constraint:** the import logic is written as a reusable function (read rows, check them, create products) separate from the script that calls it, so an admin "Import from Excel" button can be added later without rewriting it.
- An admin import button is an **add-on on request only** (DEC-150). Do not build it.

Sheet format (**Approved**, Abdullah 2026-11-30, to be sent to the client): one row per colour and size.

| Product name | Category | Fit | Price (LKR) | Colour | Size | Quantity |
|---|---|---|---|---|---|---|
| Oversized Graphic Tee | T-shirts | Oversized | 2490 | Black | M | 4 |

Row checks (**Approved**, DEC-175). Rows belong to the same product when their product names match, ignoring capital letters and extra spaces. A row is refused, with its row number and reason in the report, if:
- the product name is empty or longer than 100 characters;
- the category does not already exist (the script never creates categories);
- the price is missing, not a whole number, or 0 or less;
- the colour is empty;
- the size is not in the category's size list (FR-CAT-019);
- the quantity is not a whole number of 0 or more;
- the same product, colour and size appears on more than one row (duplicate row);
- its category, fit or price differs from the product's other rows.

Other import rules:
- **A fit that is not in the fit list is created (DEC-176).** It is matched to existing fits ignoring capital letters, so "oversized" uses "Oversized" if that exists. The report lists every fit the script created.
- **One refused row refuses the whole product (DEC-177).** None of that product's rows are loaded, and the report lists all of them with the reason. Other products still load.
- Colour codes in the SKUs follow FR-CAT-012 (DEC-174).
- **A colour and size with no row is switched off (DEC-183).** Each product gets a variant for every colour and size in its rows, but a combination with no row of its own is switched off (FR-CAT-006), so it does not appear on the site. The report lists them per product as "No row in the sheet, switched off: White / M". Staff can switch one on in the admin. A size the shop makes but has none of gets a row with quantity 0, which stays switched on and shows as Sold out.
- **Matching and limits (DEC-184).** Category, size and colour match ignoring capitals and extra spaces, like product names and fits. Fit names are 1 to 30 characters and colour names 1 to 40, the same limits as the admin forms; longer ones refuse the row. The import writes no audit log entry; each starting stock is recorded as an "Initial import" movement by System.

Acceptance criteria:
- Given a product whose M row has price 0, none of its rows are loaded and the report lists every row of that product.
- Given a row with fit "oversized" and no such fit, the fit is created once and the report says so; a second product with "Oversized" uses the same fit.
- Given a product with rows for Black / M and White / L only, it gets four variants; Black / L and White / M are switched off, do not show on the site, and are listed in the report as switched off.
- Given a product with a row for White / M with quantity 0, White / M is switched on with stock 0.

---

### FR-INV-012: Low stock and sold out on the work page
**Status:** Approved (threshold DEC-065), display details in 08 · **Source:** DEC-065, DEC-100, DEC-196

- A variant is **low stock** when its stock is at or below the store threshold (starts at 3, changeable by both roles).
- The work page (FR-ADM-005) lists low-stock variants, sold-out variants with back-in-stock waiting counts (FR-MKT-005), and orders flagged "Item missing" (FR-INV-004).
- **Only Published products are listed** in the low-stock and "sold out with customers waiting" lists (DEC-196). Draft products are left out, because most Drafts after launch are hidden on purpose and their alerts are not sent while in Draft (DEC-098). The product's own stock page still marks low and sold-out rows for every product.

Acceptance criteria:
- Given a Draft product with a variant at stock 1 and the threshold at 3, it is not in the low-stock list; its stock page still marks the row as low.

## 4. Not included at launch

| Item | Status | Ref |
|---|---|---|
| Barcode labels and scanning | Not included. Can be offered after launch on request | DEC-143 |
| Admin "Import from Excel" button | Add-on on request. Import code built to allow it | DEC-150 |
| Swapping a missing item for another size on the same order | Not included. Missing items are cancelled and refunded | DEC-145 |
| Prices, payments or customers on shop sales (point of sale) | Not included | FR-INV-003 |
| Separate stock for shop and website | Not included. One shared count | DEC-121 |

## 5. Open items for this module

| ID | Question | Priority |
|---|---|---|
| OQ-013 | Product count and the date the sheet arrives | Major |
| OQ-023 | Payment arriving after the 10-minute hold when stock is gone. Likely handled like a missing item (FR-INV-005) | Blocking for 05 |

## 6. Decisions

The decisions behind this module (DEC-121, DEC-130, DEC-143 to DEC-147, DEC-149, DEC-150, DEC-175 to DEC-177, DEC-183, DEC-184, DEC-187 to DEC-190, DEC-196) are in [decision-log.md](decision-log.md) under Inventory.
