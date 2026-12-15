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
      options: OPTIONS_FOR_LABELS,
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

  const counts = await waitingCounts(product.variants.map((v) => v.id));
  const variants = labelVariants(product.options, product.variants).map((v) => ({
    id: v.id,
    sku: v.sku,
    label: v.label,
    stock: v.stock,
    enabled: v.enabled,
    waiting: counts.get(v.id) ?? 0,
  }));
  return { id: product.id, name: product.name, variants };
}

/** A product's `options` select, in the order labelVariants() needs. */
export const OPTIONS_FOR_LABELS = {
  select: {
    values: {
      select: { id: true, label: true },
      orderBy: [{ position: "asc" as const }, { createdAt: "asc" as const }],
    },
  },
  orderBy: { position: "asc" as const },
};

/**
 * Adds "White / L" (colour, then size) to each variant and sorts them like the product page (getProduct): all of
 * the first colour's sizes, then the next colour's. Select `options` with OPTIONS_FOR_LABELS.
 */
export function labelVariants<V extends { sku: string; optionValues: { optionValueId: string }[] }>(
  options: { values: { id: string; label: string }[] }[],
  variants: V[],
): (V & { label: string })[] {
  const order = new Map(
    options.flatMap((o) => o.values).map((v, index) => [v.id, { index, label: v.label }]),
  );
  return variants
    .map((variant) => {
      const values = variant.optionValues
        .flatMap((o) => order.get(o.optionValueId) ?? [])
        .sort((a, b) => a.index - b.index);
      return {
        variant: { ...variant, label: values.map((x) => x.label).join(" / ") },
        rank: values.map((x) => String(x.index).padStart(6, "0")).join("-"),
      };
    })
    .sort((a, b) => a.rank.localeCompare(b.rank) || a.variant.sku.localeCompare(b.variant.sku))
    .map((x) => x.variant);
}
