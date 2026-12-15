import "server-only";
import { assertRole } from "../auth/require-role";
import { roleAllows } from "../auth/permissions";
import type { SessionStaff } from "../auth/session";
import { COLOUR_TYPE, SIZE_TYPE } from "../catalog/option-types";
import { db } from "../db";
import { labelVariants, OPTIONS_FOR_LABELS } from "./product-stock";

// The product search and colour-by-size stock grid of Record shop sale (FR-INV-003) and Receive stock
// (FR-INV-007). Both roles (01 §4): the page calls requireRole() first; this checks again. Draft products are
// included: imported products start as Drafts but are already on the shelf (DEC-189). An admin lookup, not a
// search bar on the shop.

/** Matches appear from this many characters (FR-INV-003). */
export const SEARCH_MIN_CHARS = 2;
const SEARCH_LIMIT = 20;

export type StockSearchResult = { id: string; name: string; draft: boolean };

export type StockGridCell = {
  size: string;
  /** "Black / M". */
  label: string;
  /** Null when the box is switched off (or never made): shown as "-" and cannot be tapped. */
  variantId: string | null;
  stock: number | null;
};

export type StockGrid = {
  id: string;
  name: string;
  /** Column headings, in the product's size order. */
  sizes: string[];
  /** One row per colour, in the product's colour order. */
  rows: { colour: string; cells: StockGridCell[] }[];
};

/** Record shop sale ("stock.shopSale") and Receive stock ("stock.adjust") both use the grid. */
async function assertStockScreen(actor: SessionStaff): Promise<void> {
  if (roleAllows(actor.role, "stock.shopSale") || roleAllows(actor.role, "stock.adjust")) return;
  await assertRole(actor, "stock.shopSale"); // writes the DENIED row and throws
}

/** Products whose name or a SKU contains `q` (any capitals), Draft and Published. Empty under 2 characters. */
export async function searchStockProducts(actor: SessionStaff, q: string): Promise<StockSearchResult[]> {
  await assertStockScreen(actor);
  const term = q.trim();
  if (term.length < SEARCH_MIN_CHARS) return [];
  const products = await db.product.findMany({
    where: {
      OR: [
        { name: { contains: term, mode: "insensitive" } },
        { variants: { some: { sku: { contains: term, mode: "insensitive" } } } },
      ],
    },
    select: { id: true, name: true, status: true },
    orderBy: [{ name: "asc" }, { productNo: "asc" }],
    take: SEARCH_LIMIT,
  });
  return products.map((p) => ({ id: p.id, name: p.name, draft: p.status === "DRAFT" }));
}

const VALUES = {
  select: { id: true, label: true },
  orderBy: [{ position: "asc" as const }, { createdAt: "asc" as const }],
};

/** The product's colours (rows) by sizes (columns) with the stock in each box. Null if the product is unknown. */
export async function getStockGrid(actor: SessionStaff, productId: string): Promise<StockGrid | null> {
  await assertStockScreen(actor);
  const product = await db.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      name: true,
      options: { select: { optionType: { select: { key: true } }, values: VALUES } },
      variants: {
        select: { id: true, stock: true, enabled: true, optionValues: { select: { optionValueId: true } } },
      },
    },
  });
  if (!product) return null;

  const valuesOf = (key: string) => product.options.find((o) => o.optionType.key === key)?.values ?? [];
  const colours = valuesOf(COLOUR_TYPE);
  const sizes = valuesOf(SIZE_TYPE);
  const byValues = new Map(
    product.variants.map((v) => [
      v.optionValues
        .map((o) => o.optionValueId)
        .sort()
        .join("|"),
      v,
    ]),
  );

  return {
    id: product.id,
    name: product.name,
    sizes: sizes.map((s) => s.label),
    rows: colours.map((colour) => ({
      colour: colour.label,
      cells: sizes.map((size) => {
        const variant = byValues.get([colour.id, size.id].sort().join("|"));
        const on = variant?.enabled ? variant : null;
        return {
          size: size.label,
          label: `${colour.label} / ${size.label}`,
          variantId: on?.id ?? null,
          stock: on?.stock ?? null,
        };
      }),
    })),
  };
}

/**
 * "Slim Chino Navy / 32" and whether the box is switched on, per variant: the names a Save on either screen
 * refuses with. Unknown IDs are left out.
 */
export async function variantNames(variantIds: string[]): Promise<Map<string, { name: string; enabled: boolean }>> {
  const variants = await db.variant.findMany({
    where: { id: { in: variantIds } },
    select: {
      id: true,
      sku: true,
      enabled: true,
      optionValues: { select: { optionValueId: true } },
      product: { select: { name: true, options: OPTIONS_FOR_LABELS } },
    },
  });
  return new Map(
    variants.map((v) => {
      const [labelled] = labelVariants(v.product.options, [v]);
      return [v.id, { name: `${v.product.name} ${labelled.label}`, enabled: v.enabled }];
    }),
  );
}
