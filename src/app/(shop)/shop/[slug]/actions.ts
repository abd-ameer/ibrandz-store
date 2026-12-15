"use server";

import { listShopProducts, PAGE_SIZE, type ShopListing } from "@/core/shop/listing";
import { parseShopQuery } from "@/core/shop/query";

// Both actions get the category and the page's query string from the browser: check them, and let
// parseShopQuery() keep only what is valid. Public data, so no role check.

function checked(categoryId: unknown, query: unknown): asserts categoryId is string {
  if (typeof categoryId !== "string" || !categoryId || typeof query !== "string" || query.length > 2000)
    throw new Error("Invalid request");
}

/** "Load more": the next products of a category, with the sort and filters the page was opened with. */
export async function loadMoreProducts(
  categoryId: string,
  offset: number,
  query: string,
): Promise<ShopListing> {
  checked(categoryId, query);
  if (!Number.isSafeInteger(offset) || offset < 0) throw new Error("Invalid request");
  const { sort, filters } = parseShopQuery(new URLSearchParams(query));
  return listShopProducts({ categoryId, sort, filters, offset, limit: PAGE_SIZE });
}

/** The number on the drawer's black button: how many products these filters leave (DES-032). */
export async function countProducts(categoryId: string, query: string): Promise<number> {
  checked(categoryId, query);
  const { filters } = parseShopQuery(new URLSearchParams(query));
  return (await listShopProducts({ categoryId, filters, offset: 0, limit: 0 })).total;
}
