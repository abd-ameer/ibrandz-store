title: P1-07 Storage adapter, Cloudinary with resizing (NFR-STOR-001, NFR-PERF-003)
labels: phase:P1
---
**Goal:** Product photos can be saved, served at the right size and deleted through one storage adapter, backed by Cloudinary. Local disk stays only for tests and CI.

**Spec (v0.31):** `scripts/spec.sh NFR-STOR-001`, `scripts/spec.sh NFR-PERF-003` (both Approved 2026-12-08, DEC-162, DEC-163). Design: `docs/tech/architecture.md` §3 (Storage adapter row). Open items: "Photo storage" and "Photo sizes" rows in `docs/dev/open-and-deferred.md`.

**Scope:**
- `src/core/storage/`: `interface Storage { put(key, bytes, contentType): Promise<{ key, width, height }>; url(key, opts?: { width?: number }): string; delete(key) }`.
- `cloudinaryStorage`: uploads on the server only (the secret never reaches the browser), `put` returns the Cloudinary public ID as `key` plus the stored width and height. `url(key, { width })` builds a delivery URL with automatic format and quality (`f_auto,q_auto`) and that width (`w_<width>`, `c_limit`, never upscale). `delete` removes the photo from Cloudinary.
- `localDiskStorage` writing under `<repo>/uploads` (git-ignored), used only when Cloudinary is not configured (tests, CI). Serve its files locally with safe keys: no path traversal outside `uploads/`. It may ignore `width`.
- Pick the implementation through `env()`: Cloudinary when `CLOUDINARY_URL` is set, otherwise local disk. Add `CLOUDINARY_URL` (optional) and `CLOUDINARY_FOLDER` (optional, default `ibrandz/dev`) to `src/core/env.ts` and `.env.example`. Every upload goes under that folder, so dev and live photos stay apart.
- Check the 5 MB limit (FR-CAT-008) in `put` before uploading; refuse anything bigger with a clear error.
- A Cloudinary image loader for `next/image` (wired in `next.config`), so Next.js does not resize photos a second time. Callers pass the stored width and height so space is reserved while loading.
- Save only key, width and height in the database, never full URLs. `ProductPhoto` already has `storageKey`, `width` and `height`. Its `sizes` field (pre-made copies) is no longer needed because Cloudinary sizes on delivery: write `{}` to it and do **not** add a migration in this issue (other P1 sessions run in parallel). Note it in the PR so it can be dropped later.
- Update `docs/dev/codebase-map.md`.

**Not in scope:** the photo upload screens and product pages (P2, FR-CAT-008). Lazy loading and per-page widths are applied there using this adapter and loader. Choosing the host and email service (OQ-043 still open for those).

**Constraints:** Invariant 10. Nothing host-specific: Cloudinary only behind the adapter. The Cloudinary SDK is imported only inside `src/core/storage/` (and the loader, which only builds URLs).

**Acceptance (tests named with these IDs):**
- [ ] NFR-STOR-001: without `CLOUDINARY_URL` the adapter is local disk; with it, Cloudinary (unit test on the selector, no network)
- [ ] NFR-STOR-001: local disk `put` then `url` serves the same bytes and content type; `delete` removes it
- [ ] NFR-STOR-001: a key containing `..` or an absolute path is refused
- [ ] NFR-STOR-001: a file over 5 MB is refused before any upload
- [ ] NFR-PERF-003: `url(key, { width: 400 })` on Cloudinary contains `f_auto`, `q_auto` and `w_400` and the folder-prefixed public ID (pure URL test, no network)
- [ ] NFR-PERF-003: the next/image loader returns a Cloudinary URL with the width next/image asks for

**Depends on:** none

**Human check (needs your Cloudinary credentials in `.env.local`):**
- Upload a ~5 MB photo through a small test script or route: it appears in the Cloudinary media library under `ibrandz/dev`.
- Open its `url(key, { width: 400 })` in the browser at 375 px: the download is under 150 KB (Network tab).
- Open it at a larger width: a bigger copy loads, never the 5 MB original.
- Call `delete`: the photo is gone from the media library.
