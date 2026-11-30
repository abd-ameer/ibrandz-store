# 11. Design System and Visual Spec (customer site)

| | |
|---|---|
| **Module status** | **Approved** 2026-11-30 (DEC-153: DES-001 to DES-100 approved as a set). Brand colours added the same day (CR-010, DEC-157: DES-101 to DES-103). Open: home page wording (OQ-055), photos (OQ-054), logo files (OQ-058) and client OK for a logo redesign (OQ-059), none of which block the build |
| **Last updated** | 2026-11-30 |
| **Depends on** | [01-scope-and-roles.md](01-scope-and-roles.md) (scope), [02-product-catalog.md](02-product-catalog.md) (cards, filters, variants), [04-cart-checkout.md](04-cart-checkout.md) (cart, checkout, bottom sheet), [09-non-functional.md](09-non-functional.md) (speed targets), [10-marketing-notifications.md](10-marketing-notifications.md) (cookie bar, alerts, footer sign-up) |
| **Used by** | The customer site build (Claude Code). The admin is **not** covered here, see section 12 |
| **Decisions** | DEC-140, DEC-141 (font), DEC-142 (cart), DEC-153 (design set), DEC-154 (home page text set by developer), DEC-155 (optional colour dots), DEC-157 (brand colours, CR-010) approved. Open: OQ-054, OQ-055 (wording only), OQ-058, OQ-059 |

## 1. What this module is

This file tells the developer (Claude Code) **how the customer site looks and is laid out** on phones and laptops. It does not add or change any behaviour. Every feature still comes from modules 01 to 10. Where this file shows a screen, the rules for what that screen *does* live in the module it links to.

The visual reference is **row.representclo.com** (studied on 2026-11-30 at 1440 x 900 for laptop and 375 x 812 for phone). The values in this file were read from the live page code (computed styles), not guessed from pictures. Where a value is our own choice rather than measured, it says *(our choice)*.

### 1.1 The one rule that matters most

> **DEC-140 (Approved, [Abdullah], 2026-11-30):** the reference site is used for **visual direction only**: typography, spacing, monochrome palette, how the product grid, product page and promo blocks are laid out, and how mobile and laptop layouts differ. **No feature is taken from it.** Features stay exactly as planned in modules 01 to 10. Nothing that belongs to the reference brand is used: no logo, wordmark, photos, product names, copy, icons or brand colours.

For Claude Code this means:

- If the reference has something that our spec does not (search, wishlist, accounts, reviews, loyalty, currency switcher, quick add, "style with", store locator, app badges), **do not build it**, even if it appears in a screenshot.
- **The I-BRANDZ brand colours are not the reference's.** They come from the client's own brand assets and are added on top of the monochrome base by CR-010 (DEC-157, section 3.1.1). DEC-140's ban on brand colours applies only to the reference brand.
- If our spec has something the reference does not (district dropdown, store credit code field, back-in-stock form, newsletter bottom sheet, policy pages), **design it in the same visual language** using the components in section 6.

### 1.2 How to read the statuses

- **Measured** values are facts about the reference. They are the starting point, not a law.
- Every requirement here (DES-xxx) was **approved by Abdullah on 2026-11-30** as a set (DEC-153), including the items marked *(our choice)*. Earlier wording below that says "Proposed" refers to the draft state and is kept for history. Design and layout are within Abdullah's delegated authority as project owner, so he can approve this file without the client, except the items marked *(client)* in section 13.
- Reference screenshots are in the `design-reference/` folder sent with this file (16 images, listed in section 14). They contain the reference brand's photos and logo, so they are **for internal reference only** and must never be committed to the public site or used as placeholder images.

## 2. Visual direction in one page

| Element | Direction |
|---|---|
| Mood | Quiet, premium streetwear. Photography does the talking, the interface stays out of the way |
| Colour | Luxury Black (#141414) and white with one light grey surface (#F7F7F7), plus **one restrained brand accent, Champagne (#B49C7C), used only on black areas** (DEC-157). Buttons, text on white and photo boxes stay monochrome. Red only for errors, green only for "In stock" |
| Type | One neo-grotesque sans family. Small UI text (12 px), medium weight for names and headings, tight negative tracking on big headlines |
| Layout | **Full bleed.** Product grids touch the screen edges with 1 to 3 px gaps. Text sits 24 px in from the edge |
| Shapes | Square corners. 0 px on big buttons and images, 2 px on small boxes (size buttons, glass buttons) |
| Images | Product photos in 3:4 portrait on a #F7F7F7 background. Lifestyle photos for the hero and banners |
| Motion | Slow, soft slides for drawers. Nothing bounces |
| Density | A lot of white space around photos, very little decoration. No shadows, no gradients except a dark fade behind hero text |

## 3. Design tokens

### 3.1 Colours (measured unless marked)

| Token | Value | Use |
|---|---|---|
| `--color-black` | `#141414` **(CR-010: I-BRANDZ Luxury Black, was the measured #000000)** | Text, primary buttons, selected states, dark areas (announcement bar, black hero, brand strip) |
| `--color-ink` | `#141414` **(CR-010, was the measured #0D0E0E)** | Borders on selected colour thumbnails. Now the same as `--color-black` so there is only one black |
| `--color-accent` | `#B49C7C` **(CR-010: I-BRANDZ Champagne Beige)** | Brand accent. **Only on `--color-black` backgrounds**, see DES-102 |
| `--color-white` | `#FFFFFF` | Page background, header on inner pages |
| `--color-surface` | `#F7F7F7` | Product image background, size buttons, input fields, info boxes |
| `--color-grey-text` | `#737373` | Secondary text: colour name, colour count, inactive chips, footer headings |
| `--color-muted` | `rgba(0,0,0,0.54)` | Sold-out size labels, struck-through text |
| `--color-faint` | `rgba(0,0,0,0.30)` | Disabled controls only, never for text people must read |
| `--color-line` | `#E5E5E5` *(our choice, reference uses #E5E7EB)* | Dividers between filter groups, footer rule |
| `--color-error` | `#AE0200` | Form errors, "Prices updated" warnings. In the reference this red is the **sale price** colour. We have no sales at launch (DEC-022), so we reuse it for errors only |
| `--color-success` | `#008700` | "In stock" label after a size is chosen, "You're in!" on the bottom sheet |
| `--overlay` | `rgba(0,0,0,0.20)` with `backdrop-filter: blur(4px)` | Behind drawers and the mobile menu |
| `--glass-bg` | `rgba(0,0,0,0.30)` with `backdrop-filter: blur(24px)` | Buttons placed on top of photos |
| `--glass-border` | `0.8px solid rgba(255,255,255,0.30)` | Border on glass buttons |

**DES-001 (Approved, changed by CR-010): no extra colours.** The UI uses only the tokens above. Product photos supply nearly all the colour on the page; the only brand colour is the champagne accent, used as DES-102 allows. The "highlight colour" named in FR-CHK-015 (the "Yes, keep me posted" button) is **black** (`--color-black`).

#### 3.1.1 I-BRANDZ brand colours (CR-010, DEC-157)

The client's brand assets came in two groups. Abdullah chose the **recommended direction** on 2026-11-30 after reviewing a reference page: keep the monochrome base and add the brand as one small accent.

| Client name | Hex | Use on the website |
|---|---|---|
| Luxury Black | `#141414` | **Used.** Replaces pure black everywhere (`--color-black`, `--color-ink`) |
| Pure White | `#FFFFFF` | **Used.** Page background (`--color-white`), unchanged |
| Champagne Beige | `#B49C7C` | **Used.** The one accent (`--color-accent`), black areas only |
| Warm Ivory | `#E8E2D9` | **Not used at launch.** Kept on record. If it is ever used as a background, the grey text and green "In stock" tokens must be darkened there (they fail contrast on ivory) |
| Muted Bronze | `#8C7961` | **Not used at launch.** Fails small-text contrast on white and ivory |
| Luxury Gold, Bright Yellow Gold, Charcoal Grey, Jet Black, off-white `#FCFCFD` (logo colours) | `#F19C02`, `#FBD52C`, `#4A4A47`, `#030302`, `#FCFCFD` | **Inside the logo file only.** Never used as UI colours |

The client's labels for which colour is the primary and secondary accent were unclear in the material Abdullah received. This does not affect the build, because only Luxury Black, White and Champagne are used.

**DES-101 (Approved, DEC-157): one black.** All black in the customer site is Luxury Black `#141414`. Hover on primary buttons stays `#333333`.

**DES-102 (Approved, DEC-157): where the champagne accent may appear.**

| Allowed | Not allowed |
|---|---|
| Announcement bar text (on black) | Any text or icon on white or `#F7F7F7` (contrast 2.63:1, fails) |
| Black hero (fallback, 7): the small eyebrow line and a 40 x 1 px rule under the headline | Buttons of any kind (primary stays black, DES-010 and 6.1 unchanged) |
| Brand strip on the home page (DES-022): small label and the square bullets | Product image boxes, cards, prices, badges, form fields |
| The accent part of the logo, when the logo sits on black (hero header, see DES-103) | Links, focus rings, selected states, error or success messages |

Champagne on `#141414` is **7.01:1** and passes AA for small text. Nothing else in the UI changes colour.

**DES-103 (Approved, DEC-157): logo.** The site uses the client's **secondary logo** (Abdullah's choice), which Abdullah may redraw to fit the site (client OK pending, OQ-059). Versions needed (OQ-058): (1) **white or light** version for the transparent header on the home hero and for black areas, which may keep its champagne or gold detail; (2) **one-colour black** (`#141414`) version for the white header, checkout header and emails; (3) a **square mark** for the favicon and the PayHere checkout logo. All as SVG, except the favicon set (PNG and ICO generated from the SVG). Until the files arrive, use the text "I-BRANDZ" in Geist 700, uppercase, 0.12em tracking, as a placeholder.

### 3.2 Typography

**Typeface.** The reference uses **STK Bureau Sans** (shown in its code as `STKBureau`), weights 300, 400, 500, 600, 700, from Smuss Type Kiosk. It is a paid font. **We use Geist** (DEC-141, see section 4).

**DES-002 (Proposed): one font family for the whole customer site** (Geist, DEC-141), loaded with `next/font/local` (self-hosted variable file, `display: swap`), Latin subset only, using weights 400, 500 and 700. Weight 300 is not needed.

Type scale (measured on the reference, in px):

| Token | Size / line height | Weight | Tracking | Case | Where it is used |
|---|---|---|---|---|---|
| `text-micro` | 10 / 15 | 400 | 0.01em | UPPERCASE | Card badges ("SOLD OUT"), small labels |
| `text-announce` | 11 / 13 | 400 | 0.01em | UPPERCASE | Announcement bar |
| `text-ui` | 12 / 16 | 400 | 0.01em | as written | **The base UI size**: nav links, product card text, filter labels, footer links, size buttons |
| `text-ui-strong` | 12 / 16 | 500 | 0.01em | as written | Product names on cards and the product page |
| `text-label` | 12 / 18 | 700 | 0 | as written | "Colour", "Size" labels on the product page, footer column titles *(our choice: 500 for footer)* |
| `text-button` | 12 / 16 | 500 | 0 | UPPERCASE | All buttons |
| `text-body` | 14 / 21 | 400 | 0.01em | as written | **(our choice, see DES-004)** Product description, policy pages, checkout helper text |
| `text-section` | 14 / 17 | 500 | 0.01em | UPPERCASE | Section headings on the home page ("NEW IN", "SHOP T-SHIRTS") |
| `text-title` | 16 / 24 | 500 | 0.01em | as written | Category page title (H1), drawer titles |
| `text-menu` | 22 / 32 | 500 | -0.02em | as written | Mobile menu main links |
| `text-hero-sm` | 24 / 24 | 500 | -0.05em | UPPERCASE in reference | Hero headline on phones |
| `text-hero` | 32 / 32 | 500 | -0.05em | UPPERCASE in reference | Hero headline on laptops |
| `text-display` | 63 / 63 | 500 | 0.01em | as written | Very large banner headings on laptop only (used once on the reference home page) |

Other measured facts:

- Default letter spacing across the reference is a tiny positive 0.133 px (about 0.01em). Large headings switch to strong negative tracking (-0.05em). This contrast is a big part of the look.
- Body line height is 1.5. Headlines use line height 1.0.
- Uppercase is used for: announcement bar, buttons, badges, section headings, the copyright line. Everything else is sentence or title case.

**DES-003 (Proposed): text size floors for our build.** The reference relies on 12 px text. That works for short labels but is hard to read for longer text on a phone. For I-BRANDZ:

| Rule | Value | Why |
|---|---|---|
| Short UI labels (names, prices, nav, filters) | 12 px allowed | Matches the look |
| Any sentence longer than one line (descriptions, policy pages, checkout notes, emails shown on screen) | **14 px minimum** | Readability on phones |
| **Form inputs** | **16 px** | iPhones zoom the page when an input under 16 px is tapped. That would break the one-page checkout feel (FR-CHK-006) |
| Prices on the product page | 12 px in the reference, **14 px** for us *(our choice)* | Price is the first thing a Sri Lankan buyer checks at LKR 1,000 to 5,000 |

**DES-004 (Proposed): contrast.** All readable text must pass WCAG AA (4.5:1 for small text). `#737373` on white is about 4.7:1 and passes. `rgba(0,0,0,0.54)` on #F7F7F7 is about 4.4:1, which is borderline, so sold-out size labels must also carry the strike line (section 6.6) so the state is not shown by colour alone. `--color-faint` (30%) is only for disabled controls. Brand colours follow DES-102: champagne only on `#141414` (7.01:1).

### 3.3 Spacing, sizes and radius (measured)

| Token | Value | Where |
|---|---|---|
| `--gutter` | **24 px** | Page side padding for all text, header, filters, footer, on both phone and laptop |
| `--grid-gap-x` | **1 px** laptop, **3 px** phone | Gap between product cards (cards are full bleed) |
| `--grid-gap-y` | **35 px** | Gap between rows of product cards |
| `--card-text-pad` | **14 px** laptop, **10 px** phone | Inset of name, colour and price under each card photo |
| `--announce-h` | **32 px** laptop, **40 px** phone | Announcement bar height |
| `--header-h` | **46 px** laptop, **63 px** phone | Main header height |
| `--btn-h` | **52 px** | Add to cart and Pay buttons |
| `--btn-h-sm` | **40 px** (reference), **44 px** for us | Size buttons, glass buttons. We raise it to 44 px so every tap target meets the 44 x 44 rule already approved for checkout (FR-CHK-006). See DES-005 |
| `--size-gap` | **4 px** | Gap between size buttons |
| `--radius-sm` | **2 px** | Size buttons, glass buttons, colour thumbnails, input fields |
| `--radius-none` | **0** | Primary buttons, images, drawers, cards |
| `--pdp-panel-w` | **472 px** | Width of the product info column on laptop |
| `--drawer-w` | **~510 px** laptop, **100%** phone | Cart drawer and Filter drawer width |

**DES-005 (Proposed): 44 px minimum tap targets everywhere on the customer site**, not only at checkout. The reference uses 40 px size buttons. On our site they are 44 px tall. The difference is hard to notice and helps on phones.

Spacing scale for everything else *(our choice, based on the reference's rhythm)*: 4, 8, 12, 16, 24, 32, 48, 64 px. Vertical space between home page sections is **0** when two photo blocks meet (they butt together like the reference) and **48 px** before and after a product carousel.

### 3.4 Breakpoints

The reference is built with Tailwind's default breakpoints. We use the same so Tailwind works without changes.

| Name | Width | Product grid | Carousel cards visible |
|---|---|---|---|
| Phone | under 768 px | **2 columns** | 2.1 (a slice of the next card shows, so people know to swipe) |
| Tablet (`md`) | 768 px and up | **3 columns** *(our choice, the reference was not measured at this width)* | 3.3 |
| Laptop (`lg`) | 1024 px and up | **4 columns** | 4.4 |
| Wide (`xl`) | 1280 px and up | **4 columns** | 5.3 |

**DES-006 (Proposed): test widths.** Every page is checked at **360, 390, 768, 1024, 1280 and 1440 px**. 360 px is the smallest width named in FR-CHK-006 and is common on budget Android phones in Sri Lanka.

### 3.5 Motion (measured)

| Item | Reference | Ours |
|---|---|---|
| Drawers (cart, filter, mobile menu) | Slide from the right, 700 ms, `cubic-bezier(0.4, 0, 0.2, 1)`, backdrop fades in | **Same curve, 400 ms** *(our choice)*. 700 ms feels slow on a phone and works against the "never feel slow" goal (NFR-PARK-001) |
| Colour swatch hover | 200 ms ease-out | Same |
| Card photo swap on hover (laptop only) | Instant fade | 200 ms fade |
| Newsletter bottom sheet | Not on reference | 300 ms ease-out, already approved in FR-CHK-015 |

**DES-007 (Proposed):** when the visitor's phone has "reduce motion" switched on (`prefers-reduced-motion`), drawers and the bottom sheet appear without sliding.

### 3.6 Icons

The reference uses thin outline icons at 16 to 20 px (bag, menu, close, chevrons, plus). **DES-008 (Proposed):** use the free **Lucide** icon set (`lucide-react`), stroke width 1.25, size 20 px in the header and 16 px elsewhere. Do not copy any icon from the reference.

## 4. Fonts: what to use and where to get them

| Font | Used on reference for | Free? | Where to get it |
|---|---|---|---|
| **STK Bureau Sans** | All text | **No, paid** | Smuss Type Kiosk, Oslo. Page: https://typekiosk.smuss.studio/bureau-sans . The page shows no prices. Use the "Buy Bureau Sans" button or email type@smuss.studio for a **web licence** quote. 6 weights plus italics, in Standard, SemiMono and Mono styles. The site has a "Trials" section for testing before buying |
| Baudot | A few decorative bits only (not visible on the pages studied) | No, paid | Delve Fonts (Fontspring, from about USD 119). **Not needed for our site** |

**Free alternatives (all SIL Open Font License, free for commercial websites):**

| Option | Why | How to load |
|---|---|---|
| **Inter Tight** *(recommended)* | Neutral neo-grotesque like Bureau Sans, built with tighter spacing for display use, so the tight headline look comes naturally. Full weight range 100 to 900 | `import { Inter_Tight } from 'next/font/google'` |
| Geist | Swiss-style sans, very clean, made by Vercel for Next.js. Slightly more "tech" in feel than Bureau Sans | `import { Geist } from 'next/font/google'` or `npm i geist` |

**DEC-141 (Approved, [Abdullah], 2026-11-30): the customer site uses Geist** (free, SIL Open Font License), weights 400, 500 and 700. **Self-hosted from the file Abdullah supplied** (Geist v1.800 from his Downloads, converted to `Geist-Variable-latin.woff2`, about 33 KB, Latin subset, upright only, in `geist-webfont.zip` with `OFL.txt`). Load it with `next/font/local` from `src/app/fonts/` and expose it as `--font-sans`; keep `OFL.txt` beside it. The zip's README has the exact code. No request to Google Fonts is needed. This answers OQ-053. Inter Tight was the Claude recommendation; Abdullah chose Geist. Geist is a little wider and more "tech" than Bureau Sans, so *(Proposed)* keep the -0.05em tracking on hero headlines and check that 12 px labels still fit on one line at 360 px.

If the client ever wants the exact reference feel, Bureau Sans can be swapped in later through the same font token. Any licence should then be in **the client's name** (same reasoning as the domain, OQ-049).

## 5. Page layouts

Each page shows the laptop layout, then what changes on a phone. Diagrams are rough and not to scale.

### 5.1 Global header and announcement bar

**Reference (measured):** a black announcement bar (32 px laptop, 40 px phone) with one centred uppercase line and a close X. Below it, a 46 px header in a 3-column grid: left links, centred logo, right icons. On the home page the header is **transparent with white text** over the hero photo. On every other page it is **white with black text**. The header stays fixed at the top while scrolling.

```
LAPTOP
+------------------------------------------------------------------+
|            ISLAND-WIDE DELIVERY ACROSS SRI LANKA            [x]  |  announcement 32px, black
+------------------------------------------------------------------+
| Shirts  T-shirts  Pants          I-BRANDZ (logo)      Track  [bag]|  header 46px
+------------------------------------------------------------------+

PHONE
+-------------------------------------+
| ISLAND-WIDE DELIVERY ACROSS SRI L [x]|  40px
+-------------------------------------+
| [menu]        I-BRANDZ        [bag] |  63px
+-------------------------------------+
```

**DES-010 (Proposed): header contents for I-BRANDZ.**

| Slot | Laptop | Phone |
|---|---|---|
| Left | Category links from the admin (FR-CAT-001, FR-CAT-002), 12 px | Menu icon (opens the mobile menu, 5.8) |
| Centre | I-BRANDZ secondary logo, SVG, about 24 px tall (white version over the home hero, black version elsewhere, DES-103) | Same, about 22 px tall |
| Right | "Track order" text link (**only if OQ-012 is approved**), cart bag icon with item count | Cart bag icon with item count |

Left out on purpose because they are not in scope: search (DEC-039), wishlist, account (DEC-012), currency or country switcher (DEC-002), store links.

- The header categories come from the admin and hide categories with no published products (FR-CAT-002). With more than about 6 categories the laptop row would get crowded. *(Proposed)* After 6 links, the rest go under a "More" link. Unlikely at launch (3 categories).
- Cart count: a small number next to the bag (12 px). Hidden when the cart is empty.

**DES-011 (Proposed): transparent header only on the home page**, and only while the hero is on screen. Once the visitor scrolls past the hero, the header turns white with black text (200 ms fade). This needs the top of every hero photo to be dark enough for white text, or a soft dark gradient (black 0% to 35%) behind the header area. The reference does exactly this fade behind its hero text.

**DES-012 (Proposed): announcement bar.** One line of text, set by the developer at launch (see OQ-055). The close X hides it for that browser session. The reference uses it for a discount code. We have **no coupons at launch** (DEC-022), so the text must be something true and useful, for example "Island-wide delivery across Sri Lanka" or "Exchanges within 7 days". It must never promise a discount. If OQ-055 decides there is nothing to say, leave the bar out completely. **Colours (DES-102):** `--color-black` background, text in `--color-accent`, uppercase 11 px with 0.08em tracking, close X in white.

### 5.2 Home page

The spec does not yet say what the home page contains (flagged as OQ-055). This is the proposed layout, built only from things already in scope.

```
LAPTOP (1440)
+------------------------------------------------------------------+
| HERO: full-width lifestyle photo, 100vh (minus bars)             |
|                                                                  |
|                       SMALL EYEBROW LINE                         |
|                    BIG HEADLINE, 32px, tight                     |
|              [ SHOP T-SHIRTS ]  [ SHOP SHIRTS ]  (glass btns)    |
+------------------------------------------------------------------+
| NEW IN                                              View all ->  |  14px uppercase, 24px in
| [card][card][card][card][card ...  (carousel, 4.4 visible)       |  full bleed, 1px gaps
+------------------------------------------------------------------+
| CATEGORY SPLIT: two (or three) photo tiles, side by side         |
| +-----------------------------+-----------------------------+    |
| | photo                       | photo                       |    |
| |                             |                             |    |
| | T-shirts (white text)       | Pants                       |    |
| | [ SHOP NOW ] glass          | [ SHOP NOW ]                |    |
| +-----------------------------+-----------------------------+    |
+------------------------------------------------------------------+
| FOOTER                                                           |
+------------------------------------------------------------------+

PHONE (375)
+----------------------+
| HERO photo, tall     |
| (about 85% of screen)|
| eyebrow              |
| HEADLINE 24px        |
| [SHOP] [SHOP]        |
+----------------------+
| NEW IN     View all  |
| [card][card][c       |  2.1 visible, swipe
+----------------------+
| category tile 1      |  stacked, each about 4:5
| category tile 2      |
| category tile 3      |
+----------------------+
| FOOTER               |
+----------------------+
```

**DES-020 (Proposed): home page sections, in order.**

| # | Section | Measured reference behaviour | Our version |
|---|---|---|---|
| 1 | Hero | Full screen (900 px tall at 1440 x 900), video or photo, text and two glass buttons sit low and centred over a dark fade | **Photo only, no video** (see DES-021). Headline, optional eyebrow line, 1 or 2 glass buttons linking to categories |
| 2 | Product carousel | Card row with Previous and Next arrows on laptop, swipe on phone, and a "Shop ..." text link with an arrow under it | "New in": the **newest published products** (same order as the Newest sort, FR-CAT-015), up to 12. A "View all" link goes to the first category. No new data is needed |
| 3 | Category split banners | Two half-width photo tiles (900 px tall on laptop), each with a small light line, a large name and two glass buttons | One tile per category (3 at launch). Laptop: tiles side by side. Phone: stacked |
| 4 | Brand strip | Not on reference | **DES-022 (Approved, DEC-157).** Black band (`--color-black`), 64 px padding top and bottom, centred. Small label "I-BRANDZ" in champagne (11 px uppercase), a headline in white (24 px/500, -0.05em, uppercase), then up to three short true facts in light grey (`#D9D9D9`, 12 px), each with a 6 px champagne square before it. At launch: "Delivery across Sri Lanka", "Exchanges within 7 days", "Secure online payment". Wording set by the developer (DEC-154); never a discount or free-delivery claim (DEC-022, DEC-024). 48 px space above it |
| 5 | Footer | See 5.7 | See 5.7 |

Left out (reference features, not in scope): loyalty sign-up banner, logo pack promotion, sale messaging, second brand line.

*(Proposed)* A "Best sellers" carousel can be added later using the Best selling sort (FR-CAT-015). Not at launch, because a new shop has no sales history and the list would be random.

**DES-021 (Proposed): no hero video.** The reference loops a video in the hero. A video is the biggest file on the page and would put the 2.5 second mobile LCP target at risk (NFR-PERF-001). Use one photo, served in phone and laptop crops (`<picture>` or `next/image` with `sizes`), loaded with priority, under about 200 KB on phones.

### 5.3 Category page (product listing)

**Reference (measured, laptop):** title 16 px medium at the top left, 24 px in, with the product count in tiny superscript. A one-paragraph description in 13 px. A row of sub-category chips. A row of large collection photo tiles. Then a thin toolbar with a grid-size switcher on the left and "Filter & Sort" on the right. Then the product grid: **4 columns, full bleed, 1 px gaps, 35 px between rows**.

**Reference (measured, phone):** same order, **2 columns with 3 px gaps**. The toolbar ("Filter & Sort") sticks under the header while scrolling.

```
LAPTOP
+------------------------------------------------------------------+
| T-shirts 24                                                      |  16px/500 + superscript count
| Short description, 14px, max 720px wide (optional)               |
|                                                                  |
| All  Shirts  T-shirts  Pants          (chips, see DES-031)       |
|------------------------------------------------------------------|
| 24 products                                        Filter & Sort |  toolbar, sticky
|------------------------------------------------------------------|
|[ card ]|[ card ]|[ card ]|[ card ]                               |  1px gaps, full bleed
|                                                                  |  35px row gap
|[ card ]|[ card ]|[ card ]|[ card ]                               |
|                       [ LOAD MORE ]                              |
+------------------------------------------------------------------+

PHONE
+----------------------+
| T-shirts 24          |
| T-shirts  Shirts  Pa |  chips scroll sideways
|----------------------|
| 24 products  Filter &|  sticky under header
|----------------------|
|[ card ]|[ card ]     |  3px gap
|[ card ]|[ card ]     |
+----------------------+
```

**DES-030 (Proposed): category page parts.**

| Part | Keep from reference? | Notes |
|---|---|---|
| Title + product count | Yes | Count is the number of products matching the current filters |
| Description | Optional | Only if the category has one. Categories have no description field today (FR-CAT-002). *(Proposed)* Leave it out at launch rather than add a field |
| Sub-category chips | Changed | We have no sub-categories. See DES-031 |
| Collection photo tiles | **No** | Collections are a future add-on (DEC-041) |
| Grid size switcher (1, 2 or 3 per row) and "Model" toggle | **No** | Features, not in scope |
| "Filter & Sort" opening a drawer | Yes | Contents follow FR-CAT-014 and FR-CAT-015, see 5.3.1 |
| 4 / 2 column full-bleed grid | Yes | Section 3.4 |
| Paging | Not measured (reference loads more on scroll) | FR-CAT-013 lets the developer choose. *(Proposed)* A "Load more" button (secondary button, centred, 48 px below the grid), 24 products per load. A button keeps the footer reachable and is easier to test than endless scroll |

**DES-031 (Proposed): category chips.** A row of text chips linking to the **other categories**, with the current one in black 500 weight and the rest in grey `#737373` 400 weight, 12 px, 8 px vertical padding. On phones the row scrolls sideways. This is only navigation between existing category pages, so it adds no feature. There is no "All products" page in the spec, so there is no "All" chip unless one is approved.

#### 5.3.1 Filter and Sort drawer

**Reference (measured, phone):** full-height panel from the right with a title "Filter & Sort" and close X. "Sort by" as a list of square checkboxes. Then filter groups as accordions separated by thin lines (Price Range, Size, ...). A fixed footer with two equal buttons: "CLEAR SELECTION" (white) and "APPLY" (black).

**DES-032 (Proposed): our drawer contents (all from FR-CAT-014 and FR-CAT-015).**

```
+-------------------------------+
| Filter & Sort             [x] |
|                               |
| Sort by                       |
| ( ) Newest                    |   one choice, radio buttons
| ( ) Price: low to high        |   (reference uses square boxes;
| ( ) Price: high to low        |    radios are clearer for one choice)
| ( ) Best selling              |
|-------------------------------|
| In stock only          [ on ] |   toggle, always visible
|-------------------------------|
| Size                      v   |   accordion, open by default
|  [XS][S][M][L][XL][XXL]...    |   same boxes as the product page
|-------------------------------|
| Fit                       v   |   checkboxes
|-------------------------------|
| Price range (LKR)         v   |   two number boxes: min, max
|-------------------------------|
|                               |
| [ CLEAR ALL ] [ SHOW 18 ]     |   sticky footer, 52px, 50/50
+-------------------------------+
```

- No colour filter (DEC-037). No product category filter (one category per page).
- The black button shows the live result count ("Show 18 products"), *(our choice)*, so customers know before they apply whether a filter leaves nothing.
- Laptop: same drawer, 510 px wide, from the right.
- When filters are active, the toolbar shows the count of active filters, for example "Filter & Sort (2)".

#### 5.3.2 Empty and loading states

| State | Design |
|---|---|
| Filters match nothing | Centred block, 64 px from the top of the grid: "No products match these filters" (14 px) and a secondary button "Clear filters" |
| Category has no published products | The category is hidden from navigation (FR-CAT-002). A direct visit shows the same empty block with "Nothing here yet" and a link to the home page |
| Loading more products | Skeleton cards: #F7F7F7 blocks in the 3:4 image space plus two grey bars for text. No spinners |

### 5.4 Product card

**Reference (measured):** the whole card is one link. Image box with `#F7F7F7` background and **3:4** ratio on laptop (**187:251, about 3:4** on phone), photo set to `object-fit: cover`. A small badge top left inside the image (10 px uppercase, 16 px in from the corner). Under the photo, 14 px in (10 px on phone): product name 12 px/500 on the left and the price on the right (laptop) or price on its own line (phone). Then the colour name in grey 12 px/500. Then small round colour swatches (15 px laptop, 12 px phone) and a grey "4 Colours" count. On laptop hover, the photo changes to the next photo.

```
LAPTOP CARD                       PHONE CARD
+---------------------------+     +-----------------+
|SOLD OUT                   |     |SOLD OUT         |
|                           |     |                 |
|        product photo      |     |  product photo  |
|        3:4 on #F7F7F7     |     |  3:4 on #F7F7F7 |
|                           |     |                 |
+---------------------------+     +-----------------+
 Oversized Graphic Tee  LKR 2,490  Oversized Graphic
 Black                             Tee
 (o)(o)(o) 3 colours               Black
                                   (o)(o) 3 colours
                                   LKR 2,490
```

**DES-040 (Proposed): our product card.**

| Element | Rule | Source |
|---|---|---|
| Photo | First photo of the first colour (FR-CAT-008). 3:4, `object-fit: cover`, `#F7F7F7` behind it | FR-CAT-008 |
| Hover photo (laptop only, devices with a mouse) | Fades to the **second photo of the same colour**, if there is one. No change on phones | Visual only |
| Badge | "SOLD OUT" in black, 10 px uppercase, when every variant has zero stock | FR-CAT-018 (Proposed) |
| Name | 12 px/500, black, up to 2 lines then cut with "..." | FR-CAT-004 |
| Price | "LKR 2,490", 12 px/400, black. One price only, never a range (FR-CAT-005). No struck-through price (no discounts at launch, DEC-022) | FR-CAT-005 |
| Colour line | Name of the first colour in grey, then "3 colours" when there is more than one | FR-CAT-004 |
| Swatches | Small circles, one per colour, up to 5 then "+2". **Only if OQ-056 approves a swatch colour per colour.** Without swatch colours, show only the text count | OQ-056 |
| Wishlist icon, quick add "+" | **Not built** | Not in scope |

### 5.5 Product page

**Reference (measured, laptop 1440 x 900):** two halves. **Left half (720 px): the photo gallery**, full height, one photo at a time with left and right arrows, a "1 / 10" counter bottom left and a full-screen icon bottom right. **Right half: an info column 472 px wide, centred in the right half, sticky** while the gallery scrolls, starting about 110 px from the top.

Info column order (measured): name (12 px/500) with price on the same line at the right, a grey info box, "Colour" label (12 px/700) with the chosen colour name in grey, **colour thumbnails** (small product photos, about 65 x 82 px, 4 px gaps, the chosen one underlined with a 1 px black line), "Size" label with the chosen size and a green "In Stock" note, and "Size Chart" as a grey underlined link on the right. **Size buttons** in a grid (64 x 40 px, 4 px gaps, `#F7F7F7`, 2 px radius). The chosen size gets bold text and a 1 px black line under it. Then a **black Add to cart button, full width, 52 px tall**. Then other blocks.

**Reference (measured, phone 375):** gallery first, **full width, 375 x 700 px**, swipe between photos, "1 / 10" counter. Then name and price on one line, 18 px in from the edges. Size buttons in **4 columns** (83 x 40 px). Add to cart full width.

```
LAPTOP
+--------------------------------+---------------------------------+
|                                |   Oversized Graphic Tee  LKR 2,490
|                                |   Fit: Oversized                 |
|        GALLERY                 |                                  |
|        (photo of chosen colour)|   Colour  Black                  |
|  <                          >  |   [img][img][img]                |
|                                |    ---                           |
|                                |   Size  M  In stock    Size guide|
|                                |   [XS][S][M][L][XL][XXL][3XL][4XL]
|                                |                                  |
| 1 / 5                     [ ]  |   [        ADD TO CART         ] |
|                                |                                  |
|                                |   Description (14px)             |
|                                |   Delivery and exchanges info    |
+--------------------------------+---------------------------------+
        720px (50%)                  472px column, centred, sticky

PHONE
+----------------------+
|                      |
|   GALLERY, swipe     |  full width, about 4:5
|                      |
| 1 / 5           [ ]  |
+----------------------+
| Oversized Tee  LKR 2,490
| Fit: Oversized       |
| Colour  Black        |
| [img][img][img]      |
| Size  M   Size guide |
| [XS][S ][M ][L ]     |  4 per row
| [XL][XXL][3XL][4XL]  |
| [   ADD TO CART    ] |
| Description          |
+----------------------+
| [ ADD TO CART ] bar  |  sticky, see DES-052
+----------------------+
```

**DES-050 (Proposed): product page parts.**

| Part | Rule | Source |
|---|---|---|
| Gallery | Photos of the **chosen colour only** (FR-CAT-008). Laptop: one big photo with arrows and a "1 / 5" counter, plus keyboard arrows. Phone: swipe, counter. Full-screen view on tap *(Proposed, small)* | FR-CAT-008 |
| Name and price | Name 14 px/500 *(we go 2 px bigger than the reference for the page title)*, price 14 px on the same line, right side | DES-003 |
| Fit | One grey line under the name: "Fit: Slim" | FR-CAT-010 |
| Colour picker | **Photo thumbnails**, not colour dots: the first photo of each colour, 65 x 82 px, 2 px radius, chosen one underlined 1 px black. Label "Colour" + chosen colour name. This works without swatch colours (OQ-056) because every colour has photos | FR-CAT-007, FR-CAT-008 |
| Size picker | See 6.6. Label "Size" + chosen size. "Size guide" link on the right, hidden when there is no chart (FR-CAT-009) | FR-CAT-007, FR-CAT-019 |
| Stock note | After a size is chosen: green "In stock" (12 px). No unit counts on the product page | Visual only |
| Main button | **ADD TO CART**, black, 52 px, full column width. When the chosen size is sold out it is replaced by the back-in-stock form (6.9) | FR-CAT-007, FR-MKT-001 |
| "Choose a size" prompt | Tapping Add to cart with no size chosen: the size row gets a short red line "Choose a size" above it and the page scrolls to it | FR-CAT-007 |
| Description | 14 px text under the button, only if the product has one | FR-CAT-004 |
| Delivery and exchanges | A light info block (`#F7F7F7`, 16 px padding, 12 px text): "Island-wide delivery. Fee shown at checkout." and "Exchanges within 7 days of delivery." with a link to the Refund Policy | DEC-122, FR-CHK-011 |

Left out (reference features): reviews and stars, promo code box, "Add to Wishlist", "Find your perfect size" tool, "Buy with Shop" express button, free shipping banner, loyalty box, "Style with" cross-sell, recommendations.

**DES-051 (Proposed): sticky info column on laptop.** The right column stays in view while the visitor scrolls through photos, as on the reference. If the column is taller than the screen, it scrolls normally.

**DES-052 (Proposed): sticky Add to cart bar on phones.** Once the main Add to cart button scrolls out of view, a slim white bar fixed to the bottom shows the price and a black "ADD TO CART" button (or "Choose a size" if none is chosen, which scrolls back up to the sizes). The reference does not have this. It helps on phones because the size buttons and the main button are far down the page. It must not cover the cookie bar: if the cookie bar is open, the sticky bar sits above it.

**Add to cart feedback (DEC-142).** Laptop (1024 px and up): after a successful add, the **cart drawer slides open** (5.6) showing the item. Phone and tablet (under 1024 px): **no drawer**. See DES-053.

**DES-053 (Proposed): add to cart on phones.** The customer stays on the product page. The bag count in the header updates, and a line appears under the button for about 4 seconds: "Added to cart" (12 px, green) with a "View cart" link to the cart page. The sticky bar (DES-052) shows the same line. No pop-up and no automatic jump to the cart page, so people can keep choosing another colour or size.

### 5.6 Cart

**Reference (measured):** the cart is a **drawer from the right**, 509 px wide on laptop, with a dimmed, blurred backdrop. Title "YOUR CART IS EMPTY" (12 px uppercase) and close X at the top. When empty: a black button "EXPLORE NEW ARRIVALS".

**DEC-142 (Approved, [Abdullah], 2026-11-30): cart layout by screen size.** This answers OQ-057.

| Screen | Cart |
|---|---|
| Laptop (1024 px and up) | **Slide-out drawer** from the right, 510 px. Opens from the bag icon and after Add to cart. A `/cart` page also exists for direct links |
| Phone and tablet (under 1024 px) | **Separate cart page** (`/cart`). The bag icon goes there. No drawer |

Both show exactly the same content and follow FR-CHK-003 and FR-CHK-004. Build them from one shared cart component so the rules cannot drift apart.

**DES-060 (Proposed): cart contents and layout.** The drawer layout is below. On the phone cart page the same parts are stacked full width, with the totals and the black CHECKOUT button in a bar fixed to the bottom of the screen.

```
+-------------------------------+
| YOUR CART (2)             [x] |
|-------------------------------|
| [img] Oversized Graphic Tee   |  image 80 x 107 (3:4)
|       Black / M               |  grey
|       LKR 2,490               |
|       [-] 1 [+]      Remove   |  44px steppers
|-------------------------------|
| [img] Slim Chino  (greyed)    |  sold-out line, 50% opacity
|       Navy / 32               |
|       SOLD OUT       Remove   |  Remove stays full strength
|-------------------------------|
|                               |
|-------------------------------|  sticky footer
| Subtotal          LKR 4,980   |
| Delivery   Calculated at      |
|            checkout           |
| [        CHECKOUT           ] |  black 52px, disabled while a
|                               |  line is blocked (FR-CHK-004)
+-------------------------------+
```

- All line states, notes and the disabled button follow FR-CHK-003 and FR-CHK-004 exactly. Notes like "Price updated" and "Only 2 left, quantity updated" are 12 px in `--color-error` under the line.
- "Checking prices..." (NFR-PERF-002) shows as a 12 px grey line above the Checkout button while the background check runs.
- Empty cart: "Your cart is empty" (12 px uppercase) and a black button "SHOP T-SHIRTS" (first category) *(our choice)*.
- No recommendations inside the cart (the reference shows a product row; not in scope). No sign-up prompts in the cart (FR-CHK-003).
- The `/cart` page has a page title "Your cart" (16 px/500) and a "Continue shopping" text link back to the last category visited *(our choice)*.

### 5.7 Footer

**Reference (measured):** white footer, columns 12 px text with 25 px line height, grey column titles, links in black. A bottom row with the copyright in uppercase and small grey legal links (11 px).

```
LAPTOP
+------------------------------------------------------------------+
| Get early access to new collections   Shop        Help            Follow      |
| [ email              ][ JOIN ]        Shirts      Track my order  Instagram   |
|                                       T-shirts    Exchanges       Facebook    |
|                                       Pants       Contact us      TikTok      |
|                                                                               |
|------------------------------------------------------------------------------|
| (c) I-BRANDZ  No 74 Stace Road, Colombo 14                                    |
| Refund Policy   Privacy Policy   Terms and Conditions   Cookie settings       |
+------------------------------------------------------------------+

PHONE: the sign-up block on top, then each column as an accordion
(title row 44px tall, tap to open), then the legal links stacked.
```

**DES-070 (Proposed): footer contents (all already in scope).**

| Block | Contents | Source |
|---|---|---|
| Newsletter | Title "Get early access to new collections", one email field and a JOIN button, nothing else. 16 px input text | FR-MKT-007, DEC-106 |
| Shop | Category links | FR-CAT-001 |
| Help | "Track my order" (**only if OQ-012 is approved**), "Exchanges and returns" (links to the Refund Policy), "Contact us": phone, WhatsApp and email for exchanges | DEC-136, OQ-058 |
| Follow | Social links, opened in a new tab | OQ-058 |
| Bottom row | Copyright and shop address, then **Refund Policy, Privacy Policy, Terms and Conditions** and **Cookie settings** | FR-CHK-011, DEC-113 |

Left out: loyalty, careers, press, app badges, country selector.

### 5.8 Mobile menu

**Reference (measured, phone):** full-screen white panel. Top row: "Close" with a left arrow. Large main links, **22 px/500, line height 32 px, -0.02em**, each with a small chevron on the right. Smaller 12 px links lower down. Country selector at the bottom.

**DES-080 (Proposed): our mobile menu.**

```
+----------------------+
| <- Close             |
|                      |
| Shirts             > |  22px/500, 48px rows
| T-shirts           > |  (rows raised from 32px to 48px tall
| Pants              > |   for tapping, DES-005)
|                      |
| Track my order       |  12px, only if OQ-012
| Exchanges & returns  |
| Contact us           |
|                      |
| Instagram  Facebook  |
+----------------------+
```

No search box, no loyalty banner, no account or wishlist icons, no country selector.

### 5.9 Checkout (one page)

The reference's checkout is a third-party page and was not studied. Ours follows FR-CHK-006 and FR-CHK-007 exactly, in the same visual language.

**DES-090 (Proposed): checkout layout.**

- **Phone:** one column, in the exact order of FR-CHK-006: Contact, Delivery address, Order summary, Pay button with the terms line. 24 px side padding.
- **Laptop:** two columns. Left (max 560 px): Contact and Delivery address. Right (400 px, sticky, `#F7F7F7` background, 24 px padding): Order summary, store credit code field, total, **Pay button and the terms line**. The behaviour and field order do not change. Only the position of the summary moves on wide screens. *(This is a layout choice; flag if Abdullah wants the single column kept on laptop too.)*
- The site header on checkout shows **only the logo** (links back to the cart) so people are not pulled away. No announcement bar, no footer columns, only the legal links at the bottom *(our choice, common practice)*.

Form field style (DES-091, Proposed):

| State | Look |
|---|---|
| Default | Label above the field, 12 px/500. Field 48 px tall, `#F7F7F7` background, no border, 2 px radius, 16 px text, 12 px inner padding |
| Focus | 1 px black outline |
| Error | 1 px `--color-error` outline, message under the field in 12 px `--color-error` (shown when the customer leaves the field, FR-CHK-006) |
| District | A native `<select>` styled the same way, so phones show their own picker |

- **Pay button:** black, 52 px, full width, text "PAY LKR 5,290" (FR-CHK-006). While processing: "PROCESSING..." and disabled (FR-CHK-012).
- **Terms line:** 12 px grey under the button, "Terms and Conditions" underlined (FR-CHK-011).
- **Store credit code:** field and a secondary "APPLY" button on one row, always visible (DEC-094).

### 5.10 Confirmation page and newsletter bottom sheet

- "Checking your payment..." state: centred, 14 px, with a thin 2 px black progress line at the top of the page. No spinner graphics.
- "Order confirmed": order number in `text-title` (16 px/500), then the order summary in the same style as the checkout summary.
- **Bottom sheet** (FR-CHK-015, all rules approved there): white sheet, 0 radius on laptop and 12 px top corners on phones *(our choice, a rounded top makes it read as a sheet)*, a 36 x 4 px grey drag handle, title 16 px/500, "YES, KEEP ME POSTED" as a black primary button and "NO THANKS" as a secondary button (white, 1 px black border) of **equal height**, so "No thanks" is clearly visible as the rule requires. Laptop: the sheet is 480 px wide, centred at the bottom.

### 5.11 Other pages

| Page | Design |
|---|---|
| Policy pages (Refund, Privacy, Terms) | Single column, max 720 px wide, centred. Title 16 px/500, headings 14 px/500, text **14 px / 1.6**. Plain, no images |
| Track my order (only if OQ-012) | Single column, max 480 px. Order number and email or phone fields in the checkout field style, black "TRACK ORDER" button. Result as a simple status list (Paid, Packed, Shipped, Delivered) with the current step in black and later steps grey |
| Product not found (Draft or wrong URL, FR-CAT-011) and 404 | Centred block: "This page is not available" (16 px/500), a short line in 14 px, black button to the home page |
| Size guide (FR-CAT-009) | Opens in the same right drawer as the cart on laptop, full screen on phone. Shows the uploaded chart image at full width, tap to zoom on phones |
| Newsletter Join link page (FR-CHK-016) | Same layout as "Product not found" with the message "You're subscribed" |

## 6. Components

### 6.1 Buttons (measured, adjusted)

| Variant | Look | Used for |
|---|---|---|
| Primary | Black (`--color-black`, #141414) background, white text, 12 px/500 uppercase, **52 px** tall (48 px in drawers footers), 0 radius, full width in forms | Add to cart, Checkout, Pay, Yes keep me posted, Apply filters |
| Secondary | White background, 1 px black border, black text, same size | Clear filters, No thanks, Load more, Apply (credit code) |
| Glass | `--glass-bg`, `--glass-border`, white 12 px uppercase text, **44 px** tall, 2 px radius, 24 px side padding | Buttons placed on photos (hero, category tiles) |
| Text link | 12 px, underlined with a 2 px offset, or followed by a small arrow | "View all", "Size guide" |
| Disabled | Primary at 30% opacity (`--color-faint`), `cursor: not-allowed` | Checkout while a line is blocked |

Hover (laptop only): primary goes to `#333333`, secondary fills black with white text, glass background goes to `rgba(0,0,0,0.45)`. 200 ms.

Every button must have a visible focus ring for keyboard users: 2 px black outline with 2 px offset (white outline on glass buttons).

### 6.2 Product card

Section 5.4.

### 6.3 Carousel

- Laptop: horizontal row with small Previous and Next arrow buttons above the right end of the row (12 px text "Previous", "Next" with chevrons, as on the reference). Scrolls one "page" of cards per click.
- Phone: native horizontal swipe with CSS scroll snap. No arrows. Shows 2.1 cards so the cut-off card hints that it scrolls.
- No auto-play.

### 6.4 Drawer (cart, filters, size guide)

Fixed panel from the right, white, full height. Laptop width 510 px, phone 100%. Header row 56 px with title (12 px uppercase 500) and close X (44 x 44 tap area). Backdrop `--overlay`. Closes on X, on backdrop tap, on Escape, and on swipe right on phones *(our choice)*. Focus is trapped inside while open and returns to the button that opened it.

### 6.5 Colour thumbnails (product page)

65 x 82 px (about 4:5), first photo of each colour on `#F7F7F7`, 4 px gap, 2 px radius. Chosen colour: 1 px black line under it. A colour where **every size is sold out** shows the thumbnail at 50% opacity with a small "Sold out" text below (10 px), but can still be chosen so the customer can sign up for alerts (FR-CAT-007, FR-MKT-001).

### 6.6 Size buttons (measured, adjusted)

| State | Look |
|---|---|
| Available | `#F7F7F7` background, no border, 2 px radius, 12 px text, **44 px** tall, equal widths in a grid with 4 px gaps |
| Chosen | Bold text (700) and a 1 px black line along the bottom edge |
| Sold out in this colour | Text at 54% black **and a thin diagonal line** across the box (the reference draws one too), plus a tiny mail icon in the bottom right corner (the reference does this, and it fits our back-in-stock alert). Still tappable: choosing it shows the alert form instead of Add to cart (FR-CAT-007) |
| Switched off for this colour | Not shown at all (FR-CAT-006) |

Grid columns:

| Size list | Laptop (472 px column) | Phone |
|---|---|---|
| Tops XS to 4XL (8 sizes) | 8 in one row | 4 per row, 2 rows |
| Waist 28 to 38 (up to 11) | 6 per row | 4 per row |

Only sizes switched on for the product are shown, in the order from FR-CAT-019.

### 6.7 Inputs, selects, checkboxes, radios, toggle

Inputs and selects: section 5.9 (DES-091). Checkboxes and radios: 18 px square or circle, 1 px black border, filled black when on, with the whole row (44 px tall) as the tap area. The "In stock only" toggle: 36 x 20 px pill, black when on.

### 6.8 Badges and status text

10 px uppercase. "SOLD OUT" black. "In stock" green 12 px sentence case. No other badges at launch (no "SALE", no "NEW").

### 6.9 Back-in-stock form (on the product page)

Replaces the Add to cart button when a sold-out size is chosen (FR-CAT-007). All rules are in FR-MKT-001 and DEC-110.

```
| This size is sold out. Get an email when it's back. |  12px
| [ your email                 ]                      |  48px field, 16px text
| [ ] Also send me new drops and arrivals             |  unticked (DEC-096)
| [        NOTIFY ME          ]                       |  black primary
```

After sending: the form is replaced by "We'll email you when Black / M is back" in 12 px, no pop-up (DEC-099).

### 6.10 Cookie bar

**Do not copy the reference.** The reference shows a large blocking box with "Accept & Close" bigger than "Preferences". That conflicts with DEC-111. Ours (FR-MKT-012, approved): a **slim bar at the bottom**, white, 1 px top line, text 12 px with a Privacy Policy link, and **Accept and Reject as two secondary buttons of the same size and weight** (neither is black, so neither is pushed). Phone: text on top, the two buttons side by side under it, 44 px tall.

### 6.11 Toasts and inline messages

No pop-up toasts. Messages appear where the action happened (under the field, inside the cart line, in place of the form). This matches the reference's quiet style and the approved rules (errors under fields, FR-CHK-006).

## 7. Imagery and photo guide

The reference look depends almost entirely on **consistent photos**. With mixed phone photos on different backgrounds, the same layout looks messy. This is the biggest design risk for I-BRANDZ (OQ-054).

**DES-100 (Proposed): product photo rules (to give to the client).**

| Rule | Value |
|---|---|
| Shape | **Portrait 3:4** (for example 1500 x 2000 px). Square or landscape photos get cropped |
| Background | Plain light grey or white, the same for every product. The site fills the image box with `#F7F7F7`, so a light grey or cut-out background blends in |
| First photo of each colour | The item laid flat or on a hanger, **front view, centred**, same distance for every product. This is the photo on the card and the colour thumbnail |
| Second photo | Back view or a model shot. Shown on card hover on laptop |
| Lighting | Even, no harsh shadows, true colour (customers buy by colour) |
| Size | At least 1500 px on the short side. Upload limit 5 MB (FR-CAT-008). The site makes smaller copies (NFR-PERF-003) |

**Lifestyle photos (hero and category tiles):** at least one strong photo per category, ideally of people wearing the clothes, with a calm or dark area where white text can sit. If the client has none at launch, the fallback is a **plain black hero (`--color-black`) with the headline in white**, a small champagne eyebrow line above it and a 40 x 1 px champagne rule under it (DES-102) (no photo) and category tiles using the best product photo on `#F7F7F7` with black text. Both still match the direction.

## 8. Responsive rules summary

| Area | Phone (under 768) | Laptop (1024+) |
|---|---|---|
| Announcement bar | 40 px, 11 px text | 32 px, 11 px text |
| Header | Menu, logo, bag. 63 px | Category links, logo, Track order, bag. 46 px |
| Hero | About 85% of screen height, headline 24 px | Full screen height, headline 32 px |
| Product grid | 2 columns, 3 px gaps | 4 columns, 1 px gaps |
| Card text | Price under the name, 10 px inset | Price right of the name, 14 px inset |
| Filter & Sort | Full-screen drawer, toolbar sticky under the header | 510 px drawer |
| Product page | Gallery full width on top, then info. Sticky Add to cart bar | Gallery left 50%, info column 472 px right, sticky |
| Size buttons | 4 per row | Up to 8 per row |
| Cart | Separate cart page, checkout bar fixed at the bottom (DEC-142) | 510 px drawer (DEC-142) |
| Checkout | One column | Two columns, summary right |
| Footer | Accordions | Columns |
| Hover effects | None | Card photo swap, button hovers |

Tablet (768 to 1023 px) uses the phone header, the phone product page layout (the 472 px info column does not fit beside a half-width gallery at this size) and a 3-column product grid.

## 9. Accessibility checklist

- Text contrast AA (DES-004). State never shown by colour alone (sold out has a line and text, errors have text).
- All interactive things reachable by keyboard, with a visible focus ring (6.1).
- Drawers trap focus and close on Escape (6.4).
- Every product photo has alt text: product name + colour + "front" or "back" *(Proposed: built from the data, staff do not type it)*.
- Tap targets 44 px (DES-005).
- Page language set to English (DEC-075).
- `prefers-reduced-motion` respected (DES-007).
- A "Skip to content" link as the first focusable element (the reference has one).

## 10. Performance notes tied to the design

These support NFR-PERF-001 to NFR-PERF-003 (awaiting Shazan) and change nothing there.

- Hero: one photo, priority loaded, no video (DES-021).
- Fonts: self-hosted with `next/font`, 3 weights only (DES-002).
- Card photos: reserved 3:4 space before they load so nothing jumps (CLS), lazy-loaded below the first screen.
- `backdrop-filter: blur()` is used only on drawers' backdrops and glass buttons. On low-end Android phones blur can be slow; *(Proposed)* if testing shows jank, replace it with a plain `rgba(0,0,0,0.45)` background.
- Carousels use CSS scroll snap, no heavy slider library needed.

## 11. Developer handoff: tokens as code

For Claude Code. Values come from section 3. The font variable name depends on OQ-053 (`--font-sans` is set by `next/font`).

```css
:root {
  /* colour */
  --color-black: #141414; /* Luxury Black, CR-010 */
  --color-ink: #141414;   /* same as black, CR-010 */
  --color-accent: #b49c7c; /* Champagne, black backgrounds only (DES-102) */
  --color-white: #ffffff;
  --color-surface: #f7f7f7;
  --color-grey-text: #737373;
  --color-muted: rgba(0, 0, 0, 0.54);
  --color-faint: rgba(0, 0, 0, 0.3);
  --color-line: #e5e5e5;
  --color-error: #ae0200;
  --color-success: #008700;
  --overlay: rgba(0, 0, 0, 0.2);
  --glass-bg: rgba(0, 0, 0, 0.3);
  --glass-border: rgba(255, 255, 255, 0.3);

  /* layout */
  --gutter: 24px;
  --grid-gap-y: 35px;
  --announce-h: 40px;
  --header-h: 63px;
  --btn-h: 52px;
  --tap: 44px;
  --pdp-panel-w: 472px;
  --drawer-w: 100vw;

  /* motion */
  --ease-drawer: cubic-bezier(0.4, 0, 0.2, 1);
  --dur-drawer: 400ms;
  --dur-fast: 200ms;
}

@media (min-width: 1024px) {
  :root {
    --announce-h: 32px;
    --header-h: 46px;
    --drawer-w: 510px;
  }
}

body {
  font-family: var(--font-sans), system-ui, sans-serif;
  font-size: 12px;
  line-height: 1.33;
  letter-spacing: 0.01em;
  color: var(--color-black);
  background: var(--color-white);
  -webkit-font-smoothing: antialiased;
}

@media (prefers-reduced-motion: reduce) {
  :root { --dur-drawer: 0ms; --dur-fast: 0ms; }
}
```

Tailwind theme extension (summary):

```js
// tailwind.config: theme.extend
colors: {
  black: '#141414', ink: '#141414', accent: '#b49c7c', surface: '#f7f7f7', 'grey-text': '#737373',
  line: '#e5e5e5', error: '#ae0200', success: '#008700',
},
fontSize: {
  micro: ['10px', '15px'], announce: ['11px', '13px'], ui: ['12px', '16px'],
  body: ['14px', '21px'], title: ['16px', '24px'], menu: ['22px', '32px'],
  'hero-sm': ['24px', '24px'], hero: ['32px', '32px'],
},
letterSpacing: { ui: '0.01em', tight: '-0.02em', hero: '-0.05em' },
borderRadius: { sm: '2px' },
transitionTimingFunction: { drawer: 'cubic-bezier(0.4, 0, 0.2, 1)' },
```

**Build order suggestion for today** *(Claude rec.)*: tokens and fonts, then header, footer and drawer shell, then product card and category page, then product page, then cart drawer, then checkout styling. The home page last, since its content depends on OQ-055.

## 12. Not covered here

- **Admin dashboard.** Desktop-first, usable on mobile (DEC-007). It should use the same font and colour tokens so it feels related, but it is a working tool: normal 14 px text, clear tables, standard form controls. It does not copy the reference's style. Its screens are specified in 08-admin.
- **Email templates** (order confirmation, shipped, alerts). Recommended: plain, black and white, the one-colour black logo at the top (DES-103), system fonts (web fonts do not load reliably in email). To be specified with 06 and 10.

## 13. Decisions needed

### 13.1 Abdullah can approve these to start building today

| ID | Proposal | Recommendation |
|---|---|---|
| DES-001 to DES-008 | Tokens, type scale, text floors, contrast, tap targets, breakpoints, motion, icons | Approve as a set |
| DES-010 to DES-012 | Header contents, transparent header on home only, announcement bar rules | Approve |
| DES-020, DES-021 | Home page sections, no hero video | Approve (content still OQ-055) |
| DES-030 to DES-032 | Category page parts, category chips, Filter & Sort drawer | Approve |
| DES-040 | Product card | Approve (swatches wait for OQ-056) |
| DES-050 to DES-053 | Product page, sticky column, sticky phone Add to cart bar, add-to-cart message on phones | Approve |
| DES-060 | Cart contents and layout (drawer on laptop, page on phone, DEC-142) | Approve |
| DES-070, DES-080 | Footer, mobile menu | Approve (links wait for OQ-058) |
| DES-090, DES-091 | Checkout layout (two columns on laptop) and field style | Approve, or say "keep one column on laptop" |
| DES-100 | Photo guide for the client | Approve and send to the client |

### 13.2 Open questions raised by this module

| ID | Question | Priority | Who answers | Recommendation |
|---|---|---|---|---|
| OQ-054 | **Photos.** Who shoots and edits product photos to the photo guide (DES-100), and does the client have any lifestyle photos for the hero and category tiles? Extends OQ-013 | **Blocking for the look**, not for the build | Client via Abdullah | Send the photo guide now. Build with the black-hero fallback until photos arrive |
| OQ-055 | **Home page content.** What does the hero headline say, which photo, and what does the announcement bar say (or is it left out)? Who changes them later? A staff-editable "homepage banner" screen in the admin would be **new scope** | Major | Abdullah (wording with the client) | Developer sets hero and announcement text at launch, changes on request. No admin editor at launch |
| OQ-056 | **Colour swatches on product cards.** Approve the optional swatch colour per colour (FR-CAT-004, the swatch row is Proposed), so cards can show colour dots? | Minor | Abdullah | Approve as optional. Cards show dots only when every colour of the product has a swatch, otherwise only "3 colours" |
| OQ-058 | **Brand assets and contact details.** The **secondary logo** (chosen by Abdullah, DEC-157) as SVG in the versions in DES-103 (white or light, one-colour black, square mark), and the Instagram, Facebook, TikTok links, WhatsApp number, phone and email for the footer. The policy drafts may already have the contact details | Major (go-live) | Client via Abdullah | Ask with the policy fill-ins |

| OQ-059 | **Logo redesign.** Abdullah may redraw the client's logo and assets to fit the site. Is the client (Mr Rilwan) OK with that, and does he approve the final version? A changed brand mark is the client's decision | Major (go-live) | Client via Abdullah | Ask before the redrawn logo goes live. The original secondary logo can be used until then |

Already open and affecting the design: **OQ-012** (Track my order link in the header, footer and menu), **OQ-013** (photos), **OQ-021** (fit names shown on the product page and filter).

### 13.3 Things the reference does that we must not copy

| Reference | Why not | Covered by |
|---|---|---|
| Blocking cookie pop-up with a bigger Accept button | Conflicts with equal Accept and Reject in a slim bar | DEC-111, 6.10 |
| Sale prices in red with struck-through old prices, "SALE" badges, promo codes in the announcement bar | No discounts at launch | DEC-022 |
| Search, wishlist, account, reviews, loyalty, store locator, currency switcher | Not in scope | 01 §1 |
| Quick add "+" on cards, grid size switcher, model toggle | Features, not in scope | DEC-140 |
| Collections tiles and "New arrivals" pages | Future add-on | DEC-041 |
| Hero video | Speed target | DES-021 |
| 40 px size buttons, 12 px long text | Tap and reading comfort | DES-003, DES-005 |

## 14. Reference screenshots (sent as `design-reference-screens.zip`)

Internal reference only, never ship these images.

| File | Shows |
|---|---|
| 01-desktop-home-hero.jpg | Laptop hero, transparent header, glass buttons |
| 02-desktop-home-product-carousel.jpg | Product carousel cards and the "Shop" link under it |
| 03-desktop-home-split-banners-footer.jpg | Split category banners and footer columns |
| 04-desktop-category-top.jpg | Category title, count, description, chips, tiles, toolbar |
| 05-desktop-category-grid.jpg | 4-column full-bleed grid and card details |
| 06-desktop-category-grid-hover.jpg | Card photo after hover |
| 07-desktop-product-page.jpg | 50/50 product page, gallery and info column |
| 08-desktop-product-size-selected-zoom.png | Close-up: colour thumbnails, chosen size, In Stock |
| 09-desktop-cart-drawer.jpg | Cart drawer and blurred backdrop |
| 10-mobile-home-hero.jpg | Phone hero and header |
| 11-mobile-category-top.jpg | Phone category top and toolbar |
| 12-mobile-category-grid.jpg | Phone 2-column grid, price under the name |
| 13-mobile-filter-sort-drawer.jpg | Phone Filter & Sort drawer with Clear and Apply |
| 14-mobile-product-gallery.jpg | Phone gallery with "1 / 10" counter |
| 15-mobile-product-options.jpg | Phone colour thumbnails, 4-column sizes, Add to cart |
| 16-mobile-menu.jpg | Phone menu with large links |

Laptop screenshots were captured at a reduced size (800 x 500 from a 1440 x 900 view), so use the measured numbers in this file, not pixel counts from the images.

## 15. Change history

| Date | Change |
|---|---|
| 2026-11-30 | Created. DEC-140 approved (reference is visual only). DES-001 to DES-100 Proposed. OQ-053 to OQ-058 raised |
| 2026-11-30 | Geist font file prepared from Abdullah's download (self-hosted woff2, `geist-webfont.zip`). OQ-053 answered: Geist (DEC-141). OQ-057 answered: drawer on laptop, separate cart page on phone and tablet (DEC-142). DES-053 added (add-to-cart message on phones) |
| 2026-11-30 | Whole design set approved (DEC-153). OQ-055: developer sets the home page headline and top bar text at launch, changed on request, no admin editor (DEC-154); the wording itself is still to come. OQ-056: colour dots on cards are optional and show only when every colour of the product has a swatch colour (DEC-155) |
| 2026-11-30 | **CR-010 (DEC-157): I-BRANDZ brand colours.** Black is now Luxury Black #141414 (`--color-black`, `--color-ink`). New `--color-accent` Champagne #B49C7C, on black areas only (DES-102). DES-101 to DES-103 and DES-022 (home brand strip) added. Ivory, Bronze and the logo golds not used in the UI. Secondary logo chosen; logo versions listed (OQ-058); new OQ-059 (client OK for a redrawn logo). Reviewed on a reference page (`ibrandz-design-reference.html`, not part of the build) |
