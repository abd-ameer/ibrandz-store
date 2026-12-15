import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { listShopCategories } from "@/core/shop/categories";

/** The navigation's categories: read on every request, once for header and footer together. */
export const navigationCategories = cache(async () => {
  await connection();
  return listShopCategories();
});
