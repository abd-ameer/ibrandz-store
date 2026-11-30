# 00. Product Overview

**Status:** Draft v0.1 · **Last updated:** 2026-11-24 · **Decisions:** see [decision-log.md](decision-log.md)

## 1. Client and business

| | |
|---|---|
| Business | I-BRANDZ, a new small men's clothing store |
| Owner | Mr Rilwan |
| Location | No 74, Stace Road, Colombo 14 |
| Products | Shirts, T-shirts, pants. Mostly casual streetwear, with other styles included too |
| Price range | Around LKR 1,000 to 5,000 per item |
| Package | Starter package |

## 2. Current operations

- Today I-BRANDZ sells **only through the physical shop**.
- There are no WhatsApp, Facebook or Instagram orders yet. That might change later, but it is not part of this project.
- Once the site is live, **all online orders go through the website** (DEC-003).
- The full product count is not known yet (OQ-013). A typical product has around 2 to 3 sizes and a few colours.

## 3. Product vision

An online store that lets customers anywhere in Sri Lanka find I-BRANDZ through social media or Google, browse on their phone, and buy with an online payment without creating an account. The shop's staff should be able to run it themselves: add products, manage stock, process orders and hand parcels to their courier.

## 4. Business objectives

| ID | Objective | Notes |
|---|---|---|
| BO-01 | Make island-wide sales possible | Main goal stated by the client |
| BO-02 | Build brand credibility | A proper website makes the brand look established |
| BO-03 | Turn social media discovery into website sales | Brand gets promoted on socials, buying happens on the site. Needs traffic source tracking (DEC-029, DEC-030) |
| BO-04 | Let the shop manage the catalog on its own | Developer loads the first batch, staff add the rest (DEC-005) |

**Success metrics:** not defined yet (OQ-016). Examples to discuss with the client: orders per month, conversion rate, share of orders coming from social traffic.

## 5. Target market and customers

- **Market:** Sri Lanka only, island-wide delivery (DEC-002).
- **Customers:** roughly 10 to 40 years old, with teens and people in their 20s and 30s being the core group.
- **Device:** mostly phones, so the customer site is mobile-first (DEC-007).

Two things follow from this audience:

- Many younger buyers may not have a card. With online payment only (DEC-008), some of them will not be able to check out. This is a known risk the client accepted.
- Some customers will be under 18. That affects marketing consent, Meta ad targeting and privacy (OQ-018).

## 6. Launch scope summary

This is a summary. The detailed, authoritative version will be in `01-scope-and-roles.md`.

| Feature | At launch? | Status | Ref |
|---|---|---|---|
| Product catalog with size and colour variants | Yes | Approved | DEC-015 to DEC-018 |
| One price per product (same for all variants) | Yes | Approved | DEC-015 |
| Photos per colour | Yes | Approved | DEC-016 |
| Stock per size and colour combination | Yes | Approved | DEC-017 |
| Sold-out variants shown as "Sold out" | Yes | Approved | DEC-018 |
| Back-in-stock email alert | Yes | Approved | DEC-019 |
| Guest checkout | Yes | Approved | DEC-011 |
| PayHere online payment (no COD) | Yes | Approved | DEC-008, DEC-009 |
| Order confirmation email | Yes | Approved | DEC-013 |
| Order lookup page with manual tracking number | Yes | Proposed | DEC-014 |
| Manual courier handling | Yes | Approved | DEC-006 |
| Size exchanges | Yes | Approved | DEC-025 |
| Store credit codes for refunds | Yes | Approved (details open) | DEC-027, DEC-028 |
| Admin with Owner and Store Manager roles | Yes | Approved (permissions open) | DEC-006 |
| Order and inventory management in admin | Yes | Approved | DEC-006 |
| GA4 analytics | Yes | Approved | DEC-029 |
| UTM tagging and Meta Pixel | Probably | Proposed | DEC-030 |
| Marketing opt-in (separate checkbox) | Yes | Approved | DEC-020 |
| Low-friction sign-up points | Yes | Proposed | DEC-021 |
| "Any other e-commerce services" | Unclear | Open | OQ-009 |

## 7. Deferred and excluded

| Item | Status | Ref |
|---|---|---|
| Coupons and discounts | Deferred to a release after launch, client agreed | DEC-022 |
| Customer accounts | Deferred, to be asked | DEC-012, OQ-008 |
| SMS notifications | Deferred | DEC-013, DEC-019 |
| Bank transfer and slip upload | Not at launch, but payment design must allow adding it | DEC-010 |
| Cash on delivery | Excluded by the client | DEC-008 |
| Courier API integration (automatic tracking) | Excluded, belongs to a higher package | DEC-014 |
| Koko | Part of Starter, added straight after launch (not live on 2026-12-10) | CR-005, DEC-120 |
| Mintpay | Excluded, belongs to a higher package | Pitch |
| Free delivery threshold | Not at launch, to be asked | DEC-024, OQ-003 |

## 8. Constraints

- **Deadline:** live site around 2026-12-10, roughly 14 days from the start of discovery. Scope has to be locked early.
- **Payments:** PayHere merchant account needs business registration. The client side (with Abdullah) is handling it. Development uses the PayHere sandbox, so this only blocks go-live, not the build (DEC-032, OQ-015).
- **Courier:** the client uses its own delivery partner with no API integration.
- **Domain and hosting:** the client has none; the developer team provides them (DEC-131). Ownership: OQ-049.

## 9. Key risks

| Risk | Impact | Mitigation |
|---|---|---|
| 14-day timeline | Rushed testing, missed features | Lock scope now, defer anything not essential |
| Shop and website share one stock count, updated by hand after shop sales (DEC-121) | Online customers buy items that are already sold | Make the shop-sale update quick on a phone, and define handling for a paid order whose item is gone (03-inventory) |
| No COD | Lower conversion, especially for young buyers without cards | Client decision, accepted. Watch checkout drop-off in GA4 |
| PayHere approval delayed | Cannot take real payments on launch day | Apply early, track OQ-015 |
| Vague scope ("any other e-commerce services") | Scope disputes, deadline slip | Resolve OQ-009 before Baseline v1.0 |
| Customers under 18 | Consent and ad targeting issues | Resolve OQ-018 |
