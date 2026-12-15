import { NextResponse, type NextRequest } from "next/server";
import { getShopCategory } from "@/core/shop/categories";
import { isShopProductSlug } from "@/core/shop/product";

// A real HTTP 404 for a Draft or unknown product address and an unknown category address. With Cache Components the
// page has already sent its headers (status 200) by the time it looks the slug up, so the lookup happens here, ahead
// of the page, and a missing one is sent to a page that calls notFound() before streaming (app/(shop)/missing).
// This is not a permission check (architecture §3: no auth in the proxy). It only decides which page answers.
// Public data, read per request: a publish shows on the next request.

export async function proxy(request: NextRequest) {
  const [, section, rawSlug] = request.nextUrl.pathname.split("/");
  let slug: string;
  try {
    slug = decodeURIComponent(rawSlug ?? "");
  } catch {
    slug = ""; // a broken %-escape is no slug
  }
  const found = section === "products" ? await isShopProductSlug(slug) : !!(await getShopCategory(slug));
  if (found) return NextResponse.next();
  return NextResponse.rewrite(
    new URL(`/missing/${section === "products" ? "product" : "category"}`, request.url),
  );
}

// Exactly one segment: /products/[slug] and /shop/[slug].
export const config = { matcher: ["/products/:slug", "/shop/:slug"] };
