"use server";

import { listShopProducts, PAGE_SIZE, type ShopListing } from "@/core/shop/listing";

/** "Load more": the next products of a category. Public data; the input is from the browser, so check it. */
export async function loadMoreProducts(categoryId: string, offset: number): Promise<ShopListing> {
  if (typeof categoryId !== "string" || !categoryId || !Number.isSafeInteger(offset) || offset < 0)
    throw new Error("Invalid request");
  return listShopProducts({ categoryId, offset, limit: PAGE_SIZE });
}
