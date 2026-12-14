import "server-only";
import { assertRole } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { db } from "../db";

// Price change history (FR-ADM-010). Owner only (01 §4: Store Manager "No", key "prices.history").
// The page calls requireRole("prices.history") first; these check again with assertRole(), which logs a
// refusal as a DENIED audit row. The rows are written by updateProduct() in products.ts.

export type PriceChangeItem = {
  id: string;
  productId: string;
  productName: string;
  oldPrice: number;
  newPrice: number;
  staffName: string;
  createdAt: Date;
};

/** Every price change, newest first: the whole store, or one product's. */
export async function listPriceChanges(
  actor: SessionStaff,
  { productId }: { productId?: string } = {},
): Promise<PriceChangeItem[]> {
  await assertRole(actor, "prices.history");
  const rows = await db.priceChange.findMany({
    where: productId ? { productId } : {},
    select: {
      id: true,
      productId: true,
      oldPrice: true,
      newPrice: true,
      staffId: true,
      createdAt: true,
      product: { select: { name: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  // PriceChange.staffId has no relation (staff are never deleted, only disabled).
  const staff = await db.staff.findMany({
    where: { id: { in: [...new Set(rows.map((r) => r.staffId))] } },
    select: { id: true, name: true },
  });
  const names = new Map(staff.map((s) => [s.id, s.name]));
  return rows.map(({ product, staffId, ...r }) => ({
    ...r,
    productName: product.name,
    staffName: names.get(staffId) ?? "Unknown",
  }));
}

/** The products that have at least one price change, by name: the page's product filter. */
export async function listPriceChangeProducts(actor: SessionStaff): Promise<{ id: string; name: string }[]> {
  await assertRole(actor, "prices.history");
  return db.product.findMany({
    where: { priceChanges: { some: {} } },
    select: { id: true, name: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
}
