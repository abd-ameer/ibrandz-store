import "server-only";
import { db } from "../db";

// Categories as the customer sees them. FR-CAT-002: a category with no Published product is hidden from
// the navigation. Public data, so no role check. Never cached: a publish shows on the next request.

export type ShopCategory = { id: string; name: string; slug: string };

/** Categories with at least one Published product, in admin (menu) order. */
export async function listShopCategories(): Promise<ShopCategory[]> {
  return db.category.findMany({
    where: { products: { some: { status: "PUBLISHED" } } },
    select: { id: true, name: true, slug: true },
    orderBy: [{ position: "asc" }, { name: "asc" }],
  });
}

/** The category behind a page address, also one with nothing published yet (11 §5.3.2). Null: no such page. */
export async function getShopCategory(slug: string): Promise<ShopCategory | null> {
  return db.category.findUnique({ where: { slug }, select: { id: true, name: true, slug: true } });
}
