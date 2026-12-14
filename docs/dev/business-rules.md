# Business rules by feature (Layer 2)

Read only the rows your issue touches. Each line is a reminder; the spec file named is the source. Rules that apply everywhere are in `CLAUDE.md`, not here.

**The business:** I-BRANDZ, No 74 Stace Road, Colombo 14 (owner Mr Rilwan). Shirts, T-shirts and pants at LKR 1,000 to 5,000. Island-wide delivery in Sri Lanka only. English only, intended for adults. Most customers come from social media on phones.

| Area | Rule | Where defined |
|---|---|---|
| Checkout | Guest checkout only. No customer accounts. Cart lives in the browser for 7 days | DEC-012, FR-CHK-001 |
| Catalog | One price per product for all sizes and colours. Prices in whole LKR | FR-CAT-005, FR-CAT-004 |
| Catalog | Variants are size x colour. Each variant has its own stock and an automatic SKU. Category code fixed at creation; colour code made from the colour name, unique per product (DEC-173, DEC-174) | FR-CAT-006, FR-CAT-012 |
| Catalog | A colour can lose its last photo after publishing: grey box on the site, "No photos" note in the admin. Size charts at least 750 px wide, width and height saved (DEC-181, DEC-182) | FR-CAT-008, FR-CAT-009 |
| Catalog | Products are never deleted. Hide = move to Draft, with a confirm step (CR-016, DEC-179) | FR-CAT-011 |
| Catalog | Sold-out variants stay visible, cannot be bought, and show the Notify me form | FR-CAT-007, FR-MKT-001 |
| Orders | Cancellation refund depends on the reason: customer asked, store credit; shop reason, money; returned undelivered, by cause. Stock goes back by reason | FR-ORD-007, FR-INV-008 |
| Payments | PayHere refunds only in full. Partial refunds are bank transfers arranged on WhatsApp. Never store bank details | FR-PAY-009, FR-ORD-010 |
| Credit | Store credit codes: valid 3 months, can be part-used, one per order | FR-CRD-003, FR-CRD-004 |
| Marketing | At launch: alerts and newsletter sign-ups are saved with consent records; nothing is sent and no analytics load. Sending, subscriber screen and analytics come in P9 | CR-011, 10 §1.1 |
| Marketing (P9) | GA4 and Meta Pixel load only after the visitor taps Accept on the cookie bar | DEC-020, FR-MKT-013 |
| Marketing (P9) | First run of alert sending: every Active alert whose variant is in stock becomes due, then the 45-minute grouping applies | DEC-159 |
| Design | The visual reference site is for look only. Never copy its features, content or brand | DEC-140 |
| Design | Placeholders until the client sends them: text wordmark "I-BRANDZ" for the logo, black-hero fallback for missing photos | DES-103, 11 §7 |
