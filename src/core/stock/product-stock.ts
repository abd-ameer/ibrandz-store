import "server-only";
import { assertRole } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { db } from "../db";
import { waitingCounts } from "./waiting-counts";

// A product's stock page (FR-INV-006, FR-MKT-005, 08 §4 "Stock (per product)"). Both roles: the page calls
// requireRole("stock.adjust"); this checks "stock.adjust" and "stock.alertCounts" again.

export type ProductStockVariant = {
  id: string;
  sku: string;
  /** "White / L": colour, then size. */
  label: string;
  stock: number;
  enabled: boolean;
  /** Waiting back-in-stock alerts (FR-MKT-005). A count, never who. */
  waiting: number;
};

export type ProductStock = { id: string; name: string; variants: ProductStockVariant[] };

/** Every variant of the product (switched-off ones too), in the order of its colours and sizes. Null if unknown. */
export async function getProductStock(actor: SessionStaff, productId: string): Promise<ProductStock | null> {
  await assertRole(actor, "stock.adjust");
  await assertRole(actor, "stock.alertCounts");
  const product = await db.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      name: true,
      options: {
        select: {
          values: { select: { id: true, label: true }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
        },
        orderBy: { position: "asc" },
      },
      variants: {
        select: {
          id: true,
          sku: true,
          stock: true,
          enabled: true,
          optionValues: { select: { optionValueId: true } },
        },
      },
    },
  });
  if (!product) return null;

  // Same order as the product page (getProduct): all of the first colour's sizes, then the next colour's.
  const order = new Map(
    product.options.flatMap((o) => o.values).map((v, index) => [v.id, { index, label: v.label }]),
  );
  const counts = await waitingCounts(product.variants.map((v) => v.id));
  const variants = product.variants
    .map((v) => {
      const values = v.optionValues
        .flatMap((o) => order.get(o.optionValueId) ?? [])
        .sort((a, b) => a.index - b.index);
      return {
        id: v.id,
        sku: v.sku,
        label: values.map((x) => x.label).join(" / "),
        stock: v.stock,
        enabled: v.enabled,
        waiting: counts.get(v.id) ?? 0,
        rank: values.map((x) => String(x.index).padStart(6, "0")).join("-"),
      };
    })
    .sort((a, b) => a.rank.localeCompare(b.rank) || a.sku.localeCompare(b.sku))
    .map(({ rank: _rank, ...v }) => v);
  return { id: product.id, name: product.name, variants };
}
