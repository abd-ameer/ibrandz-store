# 09. Non-Functional Requirements

| | |
|---|---|
| **Module status** | Draft, discovery in progress. **Not Implementation Ready.** Tech stack **Approved** 2026-11-30 (DEC-118). Photo storage **Approved** 2026-12-08: Cloudinary (DEC-162). Photos (NFR-PERF-003) **Approved** 2026-12-08 (DEC-163). NFR-PERF-001 and NFR-PERF-002 still Proposed. Host Open |
| **Last updated** | 2026-12-08 (Cloudinary for product photos, NFR-PERF-003 approved) |
| **Depends on** | [01-scope-and-roles.md](01-scope-and-roles.md) (DEC-007 responsiveness), [04-cart-checkout.md](04-cart-checkout.md) (FR-CHK-004 cart check), [02-product-catalog.md](02-product-catalog.md) (FR-CAT-008 photos) |
| **Used by** | Every module |
| **Decisions** | DEC-007, DEC-118, DEC-119, DEC-162, DEC-163 in [decision-log.md](decision-log.md) |

> **For Shazan:** items marked **Awaiting Shazan** were suggested by Claude or chosen by Abdullah, and Abdullah wants your review before they are approved. The full list is also in [open-questions.md](open-questions.md) under "Waiting for Shazan's review". The tech stack (NFR-TECH-001) was approved by Abdullah on 2026-11-30 so development can start, and NFR-PERF-003 (photos) on 2026-12-08. Your comments on both are still welcome, and any change would go through a change request.

## 1. What this module covers

| Topic | Status |
|---|---|
| Performance: page speed, cart | Drafted, section 2. Awaiting Shazan |
| Performance: photos | **Approved** 2026-12-08, section 2 (NFR-PERF-003) |
| Tech stack | **Approved**, section 3 |
| Photo storage | **Approved** 2026-12-08, section 3 (NFR-STOR-001) |
| Hosting | Open, section 3. Does not block local development |
| Security, backups, privacy and data retention (incl. NFR-PARK-002), browser and device support | Not started |

## 2. Performance

Starts from NFR-PARK-001: Abdullah's concern that the site, and especially the cart, must never feel slow. The targets below make that testable.

### NFR-PERF-001: Page speed on phones
**Status:** Proposed, **Awaiting Shazan** · **Source:** NFR-PARK-001, DEC-119, Claude rec. (Abdullah agrees)

Google's "good" Core Web Vitals thresholds on the **home, category and product pages**, tested before launch with Lighthouse or PageSpeed Insights in mobile mode (mid-range phone, 4G):

| Measure | What it means | Target |
|---|---|---|
| LCP (Largest Contentful Paint) | Main photo or heading visible | 2.5 seconds or less |
| CLS (Cumulative Layout Shift) | Page doesn't jump around while loading | Under 0.1 |
| INP (Interaction to Next Paint) | Taps respond quickly | 200 ms or less |

Acceptance criteria:
- Given the launch build on the live host, a mobile PageSpeed Insights test of the home page, one category page and one product page meets all three targets.

---

### NFR-PERF-002: Cart shows instantly
**Status:** Proposed, **Awaiting Shazan** · **Source:** NFR-PARK-001, FR-CHK-004, DEC-119

- Cart lines appear at the same moment as the rest of the page, read from the browser. No loading spinner for the cart contents.
- The background price and stock check (FR-CHK-004) is one small request and normally answers within **1 second**.
- If it takes longer, the cart stays usable and shows a small "Checking prices..." note. The Checkout button waits until the check has finished.

Acceptance criteria:
- Given a cart with 3 items, when the cart opens, all 3 lines are visible before the price check returns.
- Given the price check is slowed to 3 seconds in testing, the lines are still visible, "Checking prices..." shows, and Checkout is enabled only after the check returns.

---

### NFR-PERF-003: Photos
**Status:** **Approved** 2026-12-08 (DEC-163) · **Source:** FR-CAT-008, DEC-119, [Abdullah], based on [Claude rec.]. Approved by Abdullah without waiting for Shazan's review

- Staff can upload photos as they are, up to 5 MB (FR-CAT-008). The original is kept on Cloudinary (NFR-STOR-001).
- The system makes smaller copies automatically. Cloudinary creates them when a page asks for a photo at a given width, in the best format and quality the browser supports. Staff do nothing extra.
- A listing (category page, home tiles) photo is **under 150 KB** for a photo taken to the photo guide (11 DES-100).
- Each page asks for a width that fits how big the photo is shown on that screen, so phones never download the laptop size.
- Photos further down a page load only when the customer scrolls near them. The first photos on screen (product page main photo, home hero) load straight away.
- Photos have a fixed space reserved while loading, so the page does not jump (helps CLS). The stored width and height of each photo are used for this.

Acceptance criteria:
- Given a 5 MB product photo uploaded in the admin, when a category page is opened at 375 px wide, the browser downloads a copy of that photo under 150 KB.
- Given the same photo, when the product page is opened on a laptop, the main photo is a larger copy than on the category page, and it is not the original 5 MB file.
- Given a category page with more products than fit on one screen, photos of products below the screen are not downloaded until the customer scrolls near them.
- Given a slow connection in testing, the product grid and product page do not move when photos finish loading.

## 3. Tech stack and hosting

### NFR-TECH-001: Tech stack
**Status:** **Approved** (2026-11-30, "for now") · **Source:** DEC-118, [Abdullah], based on [Claude rec.]

| Part | Choice |
|---|---|
| Customer site and admin | **Next.js** (App Router), as **one app**: the customer site plus the admin at `/admin`, with one database (CR-013, DEC-161) |
| Database | **PostgreSQL** |
| Database access | **Prisma** |
| Product photos | **Cloudinary** (NFR-STOR-001, DEC-162) |
| Host | Must run scheduled jobs. Not chosen yet (NFR-HOST-001) |

Abdullah approved this on 2026-11-30 so development can start, describing it as approved "for now". Next.js with MongoDB is no longer the plan. Changing the stack later needs a change request. CR-012 split the site and admin into two apps on 2026-12-02; CR-013 put them back into one app on 2026-12-05, before any of the split was merged.

Points the build must respect *(Claude notes, carried from the decision)*:

| Point | Why it matters here |
|---|---|
| Stock must be reduced safely when two people buy the last item at the same moment | Use a single conditional update ("reduce by 1 only if stock is at least 1") so stock can never go below 0 (FR-PAY-006, FR-CHK-005) |
| Creating an order, reserving stock and using a credit code must all succeed or all fail together | Use one database transaction |
| The system has timed jobs: the 10-minute reservation expiry (FR-PAY-006), the 45-minute alert grouping (FR-MKT-002), 90-day alert expiry, email retries | Build each job as a small server action or route that can be triggered by any scheduler, so the code does not depend on one host. See NFR-HOST-001 |
| PayHere sends a server-to-server payment notification (FR-PAY-004) | Needs a public URL that can verify the signature and update the order reliably |

### NFR-STOR-001: Photo storage
**Status:** **Approved** 2026-12-08 · **Source:** DEC-162, [Abdullah]

Product photos, colour photos and size chart images are stored on **Cloudinary**. This settles the photo storage part of OQ-043; the host and email service are still open. Because photos no longer live on the server, the host does not need a lasting disk for them.

Build notes *(Claude notes, technical choices left to the developer)*:
- Photos still go through the storage adapter from M0. The Cloudinary adapter is used whenever Cloudinary credentials are set in `.env`; the local disk adapter stays for automated tests and CI, which have no credentials.
- Uploads go through the server, so the Cloudinary secret never reaches the browser. The 5 MB limit is checked before uploading.
- The database stores each photo's Cloudinary ID, width and height, not a full URL, so sizes and formats can change later without a migration.
- Development and live photos are kept apart (for example a separate folder per environment).
- A photo removed from a product in the admin is deleted from Cloudinary too, so the account does not fill up with unused files.
- Cloudinary does the resizing (NFR-PERF-003), so Next.js should not resize the same photo a second time (use a Cloudinary image loader).
- Check the Cloudinary plan's usage limits and terms before go-live, as for the host.

### NFR-HOST-001: Hosting
**Status:** Open · **Source:** OQ-043

Abdullah will pick the host (OQ-043). The client has no domain or hosting, so the developer team provides both (DEC-131). Whose name the domain is registered in and who pays renewals: OQ-049.

**Does not block starting development** *(Claude note, 2026-11-30)*. Local development uses a local or free hosted PostgreSQL database. The host must be chosen before:

| Needed for | Why |
|---|---|
| Testing PayHere sandbox notifications | PayHere must reach a public URL. A temporary tunnel (for example a Cloudflare or ngrok tunnel) works for early testing |
| Testing the timed jobs on a real schedule | The scheduler is part of the host setup |
| The speed test in NFR-PERF-001 | Measured on the live host |
| Go-live around 2026-12-10 | Recommended deadline for choosing: about 2026-12-03, to leave a week for deployment and testing |

Points for the choice *(Claude notes)*:
- Check the host's terms allow commercial use on the chosen plan. Some free plans are for personal use only.
- Check scheduled job limits: the reservation expiry needs to run about every minute.
- Check where PostgreSQL is hosted (on the same host or a managed service) and that backups are included.
- **One app (CR-013):** the host runs one Node.js app (site and admin together) plus the scheduler for the timed jobs. Database migrations run before each deploy.
- **Photos:** settled, they are on Cloudinary (NFR-STOR-001). A serverless host is fine for photos.
- A server region close to Sri Lanka helps the speed targets in NFR-PERF-001.

## 4. Open items for this module

| ID | Item | Priority |
|---|---|---|
| OQ-043 | Which host and email service (Abdullah). Photo storage settled (DEC-162) | Major (go-live) |
| OQ-049 | Domain ownership and renewals | Major |
| NFR-PARK-002 | How long closed alert data is kept | Parked, to cover with data retention |
| DEC-119 | Shazan's review of NFR-PERF-001 and NFR-PERF-002 (NFR-PERF-003 approved, DEC-163) | Major |
