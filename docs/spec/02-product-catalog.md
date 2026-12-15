# 02. Product Catalog

| | |
|---|---|
| **Module status** | Approved (all rules, DEC-156; swatch colour DEC-155). Starting fit list from the client (OQ-021): Slim and Regular until then, staff add more |
| **Last updated** | 2026-12-15 (p3a-04 build review: price-sort ties fall back to Newest, DEC-191; switched-off variants never count for In stock only, DEC-192); 2026-12-15 (P3a planning: which orders count for Best selling, DEC-185); 2026-12-15 (p2-04 build review: the last photo of a colour can be removed after publishing, DEC-181; size charts save width and height and must be at least 750 px wide, CR-018, DEC-182); 2026-12-15 (p2-03 build review: SKUs follow colour renames until the first publish, CR-017, DEC-180); 2026-12-15 (P2 planning: category and colour code rules DEC-173, DEC-174; products are hidden, never deleted, with a confirm step on Hide, CR-016, DEC-178, DEC-179); 2026-11-30 (inline Proposed markers resolved by DEC-156, swatch row approved by DEC-155) |
| **Depends on** | [00-product-overview.md](00-product-overview.md) |
| **Used by** | 03-inventory (stock per variant), 04-cart-checkout (variant selection), 08-admin (product management), 10-marketing-notifications (back-in-stock alerts), 11-design-system (how it looks) |
| **Decisions** | DEC-015 to DEC-018, DEC-033 to DEC-042, DEC-127, DEC-128, DEC-132 to DEC-134, DEC-155, DEC-156, DEC-173, DEC-174, DEC-178 to DEC-182, DEC-185, DEC-191, DEC-192 in [decision-log.md](decision-log.md) |

## 1. What this module covers

How products, categories, variants, photos, size charts and fit are defined, and how customers browse them (category pages, filters, sorting). Stock numbers live in `03-inventory.md`. This module only says how stock is *shown*. How pages look is in `11-design-system.md`.

## 2. Key terms

| Term | Meaning |
|---|---|
| Product | One item the shop sells, for example "Oversized Graphic Tee". Has one price. |
| Category | A group of products. Launch categories: Shirts, T-shirts, Pants. |
| Variant | One size and colour combination of a product, for example "Black / M". Stock and SKU belong to the variant. |
| Colour | A colour option on a product. Each colour has its own photos and an optional swatch colour. |
| Size | A size option on a product, for example S, M, L or 32. |
| Fit | How the item fits, for example Slim or Regular. One value per product. |
| Size chart | Measurements per size, shown on the product page. |
| Draft | A product saved in admin but not visible on the site. |
| Published | A product visible to customers. |

## 3. Requirements

---

### FR-CAT-001: Launch categories
**Status:** Approved · **Source:** DEC-033

The site launches with three categories: **Shirts**, **T-shirts**, **Pants**.

Acceptance criteria:
- Given the launch build, the main navigation shows Shirts, T-shirts and Pants.
- Given a category page, only published products in that category are listed.

---

### FR-CAT-002: Staff manage categories
**Status:** Approved (wording changed by CR-016) · **Source:** DEC-034, DEC-156, DEC-173, CR-016

Staff can create new categories and rename existing ones in the admin without a developer.

Business rules:
- Category names must be unique (case-insensitive) and 1 to 40 characters.
- Each category has a 3-letter code, set when it is created and never changed (FR-CAT-012, DEC-173).
- A category that still has products, Draft or Published, cannot be deleted. Staff must move its products to another category first. Products themselves are never deleted (CR-016).
- A category with no published products is hidden from the navigation.
- Both the Owner and the Store Manager can manage categories (01 §4).

Acceptance criteria:
- Given an admin user with permission, when they create a category "Shorts", it appears in the product form's category list straight away.
- Given a category is renamed from "T-shirts" to "Tees", the navigation and category page show the new name and existing products stay in it.
- Given a category has products, when staff try to delete it, the system blocks it and says how many products are in it.

---

### FR-CAT-003: One category per product
**Status:** Approved · **Source:** DEC-156

Each product belongs to exactly one category at launch. Showing a product in several places (like "New Arrivals") is part of the future collections add-on (DEC-041).

---

### FR-CAT-004: Product fields
**Status:** Approved · **Source:** DEC-015, DEC-016, DEC-036, DEC-155, DEC-156

| Field | Required | Rules |
|---|---|---|
| Name | Yes | 1 to 100 characters |
| Category | Yes | One existing category |
| Price | Yes | LKR, whole rupees, greater than 0 |
| Sizes | Yes | At least one |
| Colours | Yes | At least one. Name required. **Swatch colour optional** (a colour value used for dots on product cards, DEC-155) |
| Photos | Yes, per colour | See FR-CAT-008 |
| Fit | Yes | One value from the staff-managed fit list (FR-CAT-010) |
| Size chart | Yes | See FR-CAT-009 |
| Description | No | Plain text, up to 1,000 characters |
| Status | Yes | Draft or Published (FR-CAT-011) |

Fabric and care instructions are **not** included (DEC-036).

Product cards show colour dots only when **every** colour of the product has a swatch colour; otherwise they show the count, for example "3 colours" (DEC-155, 11 DES-040).

---

### FR-CAT-005: One price for all variants
**Status:** Approved · **Source:** DEC-015

Every variant of a product sells at the product's price. Variants have no price of their own.

Acceptance criteria:
- Given a product priced LKR 2,490, when the customer switches between any size and colour, the shown price stays LKR 2,490.
- Given staff change the product price, all its variants show the new price.

---

### FR-CAT-006: Variants are size x colour
**Status:** Approved · **Source:** DEC-017, DEC-156

- A variant exists for each size and colour combination staff enable on a product.
- Staff can switch off a combination the shop does not make (for example Red only in M and L). A switched-off combination does not appear on the site at all.
- Each variant has its own stock count (rules in 03-inventory) and its own SKU (FR-CAT-012).

---

### FR-CAT-007: Variant selection and sold-out display
**Status:** Approved · **Source:** DEC-018, DEC-019

Business rules:
- The customer must pick a colour and a size before "Add to cart" works.
- A variant with stock 0 stays visible, is marked **Sold out**, and cannot be selected for the cart.
- When a sold-out variant is chosen, the page offers the email back-in-stock alert instead of "Add to cart" (FR-MKT-001).
- Sizes shown depend on the chosen colour, so a size that is sold out only in that colour is marked sold out.

Acceptance criteria:
- Given no size is selected, when the customer taps "Add to cart", nothing is added and the page asks them to choose a size.
- Given "Black / M" has stock 0 and "White / M" has stock 3, when the customer picks Black, M shows as Sold out. When they pick White, M is selectable.
- Given a sold-out variant is selected, the "Add to cart" button is replaced by "Notify me when back in stock".

---

### FR-CAT-008: Photos per colour
**Status:** Approved · **Source:** DEC-016, DEC-156, DEC-181

- Each colour has its own photo set. Choosing a colour switches the gallery to that colour's photos.
- The product listing card shows the first photo of the first colour.
- Up to 6 photos per colour, JPG, PNG or WEBP, max 5 MB each. The system makes resized copies for mobile. Exact resizing is the developer's choice (guidance in NFR-PERF-003).
- A product cannot be published while any enabled colour has zero photos.
- **Removing the last photo after publishing (DEC-181).** Staff can remove the last photo of a colour on a published product. The remove confirmation adds one line: "This is Black's last photo. Black will show without a photo on the live site." The product stays published, and the colour stays selectable and buyable.
  - Product page: that colour's gallery and its colour thumbnail show a plain `#F7F7F7` box in the normal 4:5 space.
  - Listing card: uses the first photo of the first colour that has a photo. If no colour has one, a plain `#F7F7F7` box.
  - Admin product list and edit page: a "No photos: Black" note for each colour without photos.
  - The publish rule above does not change: a Draft product with a colour that has no photos still cannot be published.

Acceptance criteria:
- Given a product with Black and White, when the customer selects White, the gallery shows only White's photos.
- Given a product with a colour that has no photos, Publish is refused with a message naming that colour.
- Given a published product whose Black colour has one photo, when staff remove it, the confirmation names Black; after confirming, the product stays published, Black's thumbnail and gallery show a plain grey box, Black can still be added to the cart, and the admin shows "No photos: Black".
- Given a published product whose first colour has no photos and whose second colour has photos, the listing card shows the second colour's first photo.

---

### FR-CAT-009: Size chart
**Status:** Approved (CR-018) · **Source:** DEC-036, DEC-128, DEC-156, DEC-182, CR-018

The product page shows a size chart that the customer can open (a "Size guide" link that opens a panel, 11 §5.11).

- Each category has **one size chart**, for example one for T-shirts and one for pants.
- A product can have **its own chart** instead, for example an oversized tee whose measurements differ. If it has one, that chart is shown; if not, the category's chart is shown.
- Charts are **uploaded as an image** (JPG, PNG or WEBP). There is no typed table at launch.
- **Image size (DEC-182, CR-018).** Max 5 MB, the same as photos. The image must be **at least 750 px wide**; a narrower upload is refused with "Size chart must be at least 750 px wide." There is no maximum, because the site asks Cloudinary for a smaller copy and never enlarges it: 750 or 1080 px wide on phones (full screen), 1020 px wide in the 510 px laptop drawer (11 §5.11).
- The chart's **width and height in px are saved** at upload and used to reserve its space while it loads (NFR-PERF-003), so the size guide does not jump.
- Guidance for the client, not checked by the system: 1080 x 1350 px portrait (4:5), or 1080 x 1080 for a short chart; text at least about 30 px tall in the image; at most 6 to 7 size columns across; black text on white.
- If neither the product nor its category has a chart, the "Size guide" link is hidden.

Acceptance criteria:
- Given the T-shirts category has a chart and a T-shirt product has none, the product page's "Size guide" opens the category chart.
- Given a product has its own chart, its "Size guide" opens that chart, not the category's.
- Given neither has a chart, no "Size guide" link is shown.
- Given a chart image 700 px wide, the upload is refused with "Size chart must be at least 750 px wide."
- Given a 1080 x 1350 chart is uploaded, its width and height are saved, and opening the size guide on a 375 px phone reserves a 4:5 space before the image loads.

---

### FR-CAT-010: Fit
**Status:** Approved (CR-006) · **Source:** DEC-036, DEC-133, DEC-156

- Each product has one fit value, shown on the product page and used by the Fit filter.
- The fit list is **managed by staff in the admin**: they can add new fit values themselves (CR-006). The client sends his current fits as the starting list (OQ-021). Slim and Regular are confirmed and seeded.
- Fit names are unique, not case-sensitive, 1 to 30 characters, so "Slim" and "slim" can't both exist.
- A fit used by any product can be renamed but not deleted.

Acceptance criteria:
- Given staff add the fit "Oversized", it appears straight away in the product form's fit list and, once a published product uses it, in the Fit filter.
- Given "Slim" exists, adding "slim" is refused with "This fit already exists".

---

### FR-CAT-011: Draft and Published
**Status:** Approved (changed by CR-016) · **Source:** DEC-040, DEC-156, DEC-178, DEC-179

- New products are saved as **Draft** by default and are not visible on the site, in filters or in sorting.
- Staff publish a product when it is ready and can move it back to Draft at any time.
- Products are **never deleted** at launch (CR-016, DEC-178). To take a product off the website, staff move it back to Draft (shown to staff as **Hide**). Its SKUs, stock, photos and history all stay.
- Hiding a Published product needs a confirm step (DEC-179): "This takes it off the website. Continue?" with **Hide** and **Cancel**. Publishing needs no confirm.

Acceptance criteria:
- Given a Draft product, when a customer opens its URL directly, they see a "Product not found" page.
- Given staff publish it, it appears on its category page right away.
- Given a Published product is moved to Draft while it is in someone's cart, the cart shows that line as "No longer available" and checkout is blocked until it is removed (FR-CHK-004).
- Given staff tap Hide on a Published product and then Cancel, it stays Published.
- Given any admin product page, there is no Delete action for the product.

---

### FR-CAT-012: Automatic SKUs
**Status:** Approved (changed by CR-017) · **Source:** DEC-042, DEC-132, DEC-156, DEC-173, DEC-174, DEC-180

The system creates a SKU for every variant automatically. Staff do not type SKUs.

Format: `{CATEGORY CODE}-{PRODUCT NO}-{COLOUR CODE}-{SIZE}`, for example `TSH-0042-BLA-M`.

Rules:
- Category code (DEC-173): 3 capital letters A to Z, unique across the store. When staff create a category, the box is pre-filled with the first 3 letters of the name in capitals, skipping anything that is not a letter ("T-shirts" gives TSH). Staff can change it before saving. It **cannot be changed after saving**. Launch codes: Shirts SHR, T-shirts TSH, Pants PNT.
- Colour code (DEC-174): made by the system, staff never type it. It is the first 3 letters of the colour name in capitals, skipping spaces, digits and symbols (Black BLA, Navy NAV, Light Blue LIG). It only has to be unique within one product, because the product number already makes the SKU unique across the store. If two colours of the same product give the same code, the second one gets its last letter replaced by 2, the next by 3, and so on (Light Blue LIG, Light Grey LI2). A name with fewer than 3 letters is padded with X at the end; a name with no letters at all uses COL. While the product has never been published, renaming a colour rebuilds its code with the same rules; from the first publish it is fixed (DEC-180).
- Size code: the size as it appears in the size list (M, 3XL, 32).
- Product number: 4 digits, running across the whole store.
- SKUs are unique. **Until a product is first published, its SKUs follow colour renames** (CR-017, DEC-180), so a typo such as "Balck" can be fixed before customers can order. **From the first publish onward, SKUs never change**, even if a category, colour or size is renamed, and moving the product back to Draft does not unlock them. Only the renamed colour's code is rebuilt; the other colours keep theirs.
- The admin product page shows "SKUs are fixed after the first publish." next to the SKUs.
- SKUs show on the admin product page and on order details so staff can pick the right item.

Acceptance criteria:
- Given a product that has never been published with colour "Balck" and SKU `TSH-0042-BAL-M`, when staff rename the colour to "Black", the SKU becomes `TSH-0042-BLA-M`.
- Given a product that was published once, even if it is now back in Draft, when staff rename a colour, its SKUs do not change.
- Given a never-published product with Light Blue (LIG), when staff rename another colour to "Light Grey", it gets LI2.

---

### FR-CAT-013: Category listing page
**Status:** Approved · **Source:** DEC-156

- Shows published products of one category as cards with photo, name and price (card details in 11 DES-040).
- Works mobile-first (DEC-007).
- No more than 24 products are loaded at once, with a "Load more" button for the next 24 (11 DES-030).

---

### FR-CAT-014: Filters
**Status:** Approved · **Source:** DEC-037, DEC-156, DEC-192

Filters on category pages: **Size**, **Price range**, **Fit**, **In stock only**. There is **no colour filter**.

Logic:
- Several values in one filter means OR (Size M or L). Different filters combine with AND.
- Size filter matches a product if any colour has that size enabled.
- "In stock only" hides products with no stock in any variant. With a size also chosen, it shows only products where that size has stock in at least one colour.
- A variant staff have switched off (FR-CAT-006) never counts toward "In stock only", even if it still shows stock in the database (DEC-192).
- Price range uses min and max in LKR, entered in two number boxes (11 DES-032).

Acceptance criteria:
- Given the filter Size = M and In stock only, a product where M is sold out in every colour is hidden, and a product with M in stock in one colour is shown.
- Given Fit = Slim, only Slim products are listed.

---

### FR-CAT-015: Sorting
**Status:** Approved · **Source:** DEC-038, DEC-156, DEC-185, DEC-191

Sort options: **Newest**, **Price: low to high**, **Price: high to low**, **Best selling**.

- Default sort is Newest, by the date the product was first published.
- Best selling counts units sold in paid, non-cancelled orders in the last 90 days (removed items not counted). Ties fall back to Newest.
- Price: low to high and Price: high to low also fall back to Newest when two or more products are tied on price (DEC-191).
- Which orders count (DEC-185): orders that are **Paid, Packed, Shipped or Delivered** and were paid in the last 90 days. Lines removed by partial cancellation (FR-ORD-010) do not count. Cancelled orders (any reason, including "Returned undelivered") and unpaid or expired orders do not count. With no orders yet, every product ties and the sort falls back to Newest.

---

### FR-CAT-016: No product search at launch
**Status:** Approved · **Source:** DEC-039

There is no search bar. The client expects the catalog to stay small. Can be revisited if the catalog grows.

---

### FR-CAT-017: Room for other product types
**Status:** Approved (design constraint) · **Source:** DEC-035

The launch build only supports clothing options (size and colour). The data model must not hard-wire "size" and "colour" in a way that blocks adding other option types later, for example volume (50 ml, 100 ml) for perfumes. Adding a new product type later is development work, not something staff do in the admin.

How to meet this is the developer's choice, but it must be explained in the technical design.

---

### FR-CAT-018: Fully sold-out products
**Status:** Approved · **Source:** DEC-156

A published product with zero stock in every variant stays listed with a **Sold out** badge on its card, sorted after products with stock. It is hidden only when "In stock only" is on.

---

### FR-CAT-019: Size lists
**Status:** Approved · **Source:** DEC-127, DEC-134, DEC-156

| Size list | Sizes, in this order | Used by |
|---|---|---|
| Tops | XS, S, M, L, XL, XXL, 3XL, 4XL | Shirts, T-shirts |
| Waist | 28 to 38 | Pants |

- Each category uses one size list. New categories pick one of the two.
- Staff switch on only the sizes each product comes in (FR-CAT-006).
- The waist list includes every number from 28 to 38 (28, 29, 30 ... 38), since staff only switch on the ones they stock.
- The size filter on a category page shows only the sizes used by that category's published products, in the order above.

Acceptance criteria:
- Given a T-shirt product, the size options offered to staff are XS to 4XL.
- Given a pants product, the size options offered to staff are waist sizes 28 to 38.
- Given the pants page, the size filter shows waist numbers, not letters.

## 4. Not in launch

| Item | Status | Ref |
|---|---|---|
| New Arrivals / seasonal drop collections | Future add-on, offered separately. Not a launch proposal | DEC-041 |
| Search bar | Not included | DEC-039 |
| Colour filter | Not included | DEC-037 |
| Fabric and care instructions | Not included | DEC-036 |
| Non-clothing product types (perfume etc.) | Future development | DEC-035 |
| Price per variant | Not included | DEC-015 |

## 5. Open items for this module

| ID | Question | Priority |
|---|---|---|
| OQ-021 | Starting list of fit values from the client. Slim and Regular seeded until then; staff can add more (DEC-133) | Minor (does not block the build) |
