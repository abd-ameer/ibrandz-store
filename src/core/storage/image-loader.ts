"use client";

// The next/image loader (wired in next.config.ts), so Next.js never resizes a photo a second time (NFR-PERF-003).
// It runs in the browser too: no imports of env or server code here. `src` is what storage().url(key) returned.

// The delivery part of a Cloudinary photo URL, with or without a width already on it.
const DELIVERY = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/f_auto,q_auto)(,c_limit,w_\d+)?\//;

export default function imageLoader({
  src,
  width,
}: {
  src: string;
  width: number;
  quality?: number;
}): string {
  // c_limit: never upscale.
  if (DELIVERY.test(src)) return src.replace(DELIVERY, `$1,c_limit,w_${width}/`);
  // Local disk photos and files in public/ have one size; the query only tells next/image the widths differ.
  return `${src}${src.includes("?") ? "&" : "?"}w=${width}`;
}
