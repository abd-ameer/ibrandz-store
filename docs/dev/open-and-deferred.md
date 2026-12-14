# Open and deferred items (Layer 2)

If your issue touches one of these, do exactly what the last column says. Anything else unclear: stop and label the issue `agent:blocked`.

| Item | Status | What to do |
|---|---|---|
| Payment arriving after the 10-minute hold (FR-PAY-007) | Open, OQ-023 | Log it, keep the payment reference, show it on the Owner's Needs attention card. Nothing more |
| Store Manager money refunds | Open, OQ-052 | Owner only |
| Back-in-stock sending, subscriber screen and export, cookie bar, GA4, Meta Pixel | P9, about one week after launch (CR-011) | Only in P9 issues. Before that, save alerts and sign-ups with consent records, and keep every P9 field in the schema |
| Meta ads in launch week | Open, OQ-060 | If the client says yes, the cookie bar and Pixel move back to launch. Not decided yet |
| Koko (buy now, pay later) | After launch | Do not build. Keep the payment method field (FR-PAY-002) |
| Coupons, newsletter sender, SMS promotions | After launch | Do not build. Keep the order discount field at 0 (FR-ORD-002) |
| Real delivery fees | Placeholders (DEC-152) | Seed the placeholder values from FR-CHK-008, editable in Settings |
| Fit list | Starts with Slim, Regular | Staff add more in the admin |
| Logo, contacts, social links, home page wording, photos | Waiting on the client (OQ-055, OQ-058, OQ-059) | Clearly marked placeholders: text wordmark "I-BRANDZ" (DES-103), black-hero fallback (11 §7) |
| Policy page text | Client drafts | Placeholder text until then (`policy-pages-brief.md`) |
| Security, backups, data retention, browser support | 09 round 2 not written | Normal good practice; flag anything that needs a business decision |
| Photo storage | **Cloudinary** (DEC-162, NFR-STOR-001) | Cloudinary adapter behind the storage adapter, used when Cloudinary credentials are set; local disk adapter only for tests and CI. Store Cloudinary ID, width and height, not URLs |
| Photo sizes and lazy loading | **Approved** (NFR-PERF-003, DEC-163) | Build it: Cloudinary copies per display width, listing photo under 150 KB, lazy load below the screen, reserved space |
| Page speed and cart speed targets | Awaiting Shazan (NFR-PERF-001, NFR-PERF-002) | Use as guidance only, no extra work just to meet them |
| Host, email service | Not chosen (OQ-043). One Node.js app plus the scheduler (CR-013) | Build behind adapters; nothing host-specific. Email goes through the email adapter (SMTP, Mailpit locally) |
| Order-confirmation email can be lost if the process crashes between the order transaction commit and `sendEmail()` (found in P1-03; the P1-03 outbox retry only covers emails that were actually queued) | Open, OQ-061 | Do not build extra reconciliation in P5 until OQ-061 is answered. If it comes back yes, add a periodic job that finds orders with no corresponding sent/queued outbox record and re-queues them |
