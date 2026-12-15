import "server-only";
import { COLOUR_TYPE, SIZE_TYPE } from "../catalog/option-types";
import { listingPhotoFor } from "../catalog/photos";
import { SIZE_LISTS } from "../catalog/size-lists";
import { db } from "../db";
import type { Prisma } from "../generated/prisma/client";
import { storage } from "../storage";
import { NO_FILTERS, type ShopFilters, type ShopSort } from "./query";

export type { ShopFilters, ShopSort } from "./query";

// The products customers see (FR-CAT-013). Only Published ones, ever (FR-CAT-011). Public data, so no role
// check. Stock and price are read on every call: never wrap this in "use cache" (architecture §5).

/** No more than this many are loaded at once (FR-CAT-013). */
export const PAGE_SIZE = 24;

export type ShopProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  /** For <Image>: the storage loader adds the width (NFR-PERF-003). null: show the plain box. */
  photoUrl: string | null;
  /** The next photo of the same colour, for hover on a laptop. */
  hoverPhotoUrl: string | null;
  firstColour: string | null;
  colourCount: number;
  /** One swatch per colour, or null when any colour has none: then show "N colours" (DEC-155). */
  swatches: string[] | null;
  soldOut: boolean;
};

export type ShopListing = { products: ShopProduct[]; total: number; hasMore: boolean };

// The last key makes the order complete, so paging never repeats or skips a product.
const NEWEST: Prisma.ProductOrderByWithRelationInput[] = [
  { publishedAt: { sort: "desc", nulls: "last" } },
  { productNo: "desc" },
];
// Best selling is not here: it needs the sales of the last 90 days (salesByProduct).
const ORDER: Record<Exclude<ShopSort, "best-selling">, Prisma.ProductOrderByWithRelationInput[]> = {
  newest: NEWEST,
  "price-asc": [{ price: "asc" }, ...NEWEST],
  "price-desc": [{ price: "desc" }, ...NEWEST],
};

// DEC-185: these orders, paid in the last 90 days. Cancelled (any reason), unpaid and expired ones never count.
const COUNTED_STATUSES = ["PAID", "PACKED", "SHIPPED", "DELIVERED"] as const;
const SALES_DAYS = 90;

// FR-CAT-018: stock in an enabled variant. Without it a product is Sold out and sorts after the rest.
const AVAILABLE: Prisma.VariantWhereInput = { enabled: true, stock: { gt: 0 } };

const SELECT = {
  id: true,
  name: true,
  slug: true,
  price: true,
  // The colours on the product: those with an enabled variant.
  options: {
    where: { optionType: { key: COLOUR_TYPE } },
    select: {
      values: {
        where: { variants: { some: { variant: { enabled: true } } } },
        select: { id: true, label: true, swatchHex: true },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      },
    },
  },
  photos: {
    select: { optionValueId: true, storageKey: true },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  },
} satisfies Prisma.ProductSelect;

type Row = Prisma.ProductGetPayload<{ select: typeof SELECT }>;

function toShopProduct(row: Row, soldOut: boolean): ShopProduct {
  const colours = row.options.flatMap((o) => o.values);
  const photos = row.photos.map((p) => ({ colourId: p.optionValueId, key: p.storageKey }));
  const photo = listingPhotoFor(
    colours.map((c) => c.id),
    photos,
  );
  const hover = photo && photos.filter((p) => p.colourId === photo.colourId)[1];
  const swatches = colours.flatMap((c) => c.swatchHex ?? []);
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    price: row.price,
    photoUrl: photo ? storage().url(photo.key) : null,
    hoverPhotoUrl: hover ? storage().url(hover.key) : null,
    firstColour: colours[0]?.label ?? null,
    colourCount: colours.length,
    swatches: colours.length > 0 && swatches.length === colours.length ? swatches : null,
    soldOut,
  };
}

type Tx = Prisma.TransactionClient;

/** Units sold per product in the last 90 days (DEC-185), removed pieces taken off. Products with none are absent. */
async function salesByProduct(tx: Tx, categoryId: string | undefined): Promise<Map<string, number>> {
  const since = new Date(Date.now() - SALES_DAYS * 24 * 60 * 60 * 1000);
  const lines = await tx.orderLine.groupBy({
    by: ["variantId"],
    where: {
      order: { status: { in: [...COUNTED_STATUSES] }, paidAt: { gte: since } },
      variant: { product: { categoryId } },
    },
    _sum: { quantity: true, removedQuantity: true },
  });
  const variants = await tx.variant.findMany({
    where: { id: { in: lines.map((l) => l.variantId) } },
    select: { id: true, productId: true },
  });
  const productOf = new Map(variants.map((v) => [v.id, v.productId]));
  const sales = new Map<string, number>();
  for (const line of lines) {
    const productId = productOf.get(line.variantId);
    const sold = (line._sum.quantity ?? 0) - (line._sum.removedQuantity ?? 0);
    if (productId && sold > 0) sales.set(productId, (sales.get(productId) ?? 0) + sold);
  }
  return sales;
}

/** `take` products from `skip`, in the chosen order. */
async function pageOf(
  tx: Tx,
  where: Prisma.ProductWhereInput,
  sort: ShopSort,
  sales: Map<string, number> | null,
  skip: number,
  take: number,
): Promise<Row[]> {
  if (take <= 0) return [];
  if (sort !== "best-selling" || !sales) {
    return tx.product.findMany({
      where,
      select: SELECT,
      orderBy: ORDER[sort === "best-selling" ? "newest" : sort],
      skip,
      take,
    });
  }
  // Most sold first; a tie falls back to Newest (FR-CAT-015). Only ids are sorted here, then one page is read.
  const all = await tx.product.findMany({ where, select: { id: true, publishedAt: true, productNo: true } });
  const time = (d: Date | null) => d?.getTime() ?? -Infinity;
  all.sort(
    (a, b) =>
      (sales.get(b.id) ?? 0) - (sales.get(a.id) ?? 0) ||
      time(b.publishedAt) - time(a.publishedAt) ||
      b.productNo - a.productNo,
  );
  const ids = all.slice(skip, skip + take).map((p) => p.id);
  const rows = await tx.product.findMany({ where: { id: { in: ids } }, select: SELECT });
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

/** FR-CAT-014: OR inside one filter, AND between filters. */
function filterConditions({
  sizes,
  fitIds,
  minPrice,
  maxPrice,
  inStockOnly,
}: ShopFilters): Prisma.ProductWhereInput[] {
  const conditions: Prisma.ProductWhereInput[] = [];
  if (fitIds.length > 0) conditions.push({ fitId: { in: fitIds } });
  if (minPrice !== undefined || maxPrice !== undefined)
    conditions.push({ price: { gte: minPrice, lte: maxPrice } });
  if (sizes.length > 0 || inStockOnly) {
    // One enabled variant must meet the size and the stock rule together: "M in stock in one colour".
    conditions.push({
      variants: {
        some: {
          enabled: true,
          ...(inStockOnly ? { stock: { gt: 0 } } : {}),
          ...(sizes.length > 0
            ? {
                optionValues: {
                  some: {
                    optionValue: { label: { in: sizes }, productOption: { optionType: { key: SIZE_TYPE } } },
                  },
                },
              }
            : {}),
        },
      },
    });
  }
  return conditions;
}

/**
 * One page of Published products: those with stock first, then the sold-out ones, each group in the chosen
 * order (Newest by default) and narrowed by `filters`. Without `categoryId` it lists the whole shop. `limit` is
 * capped at PAGE_SIZE; `total` counts every product that matches the filters.
 */
export async function listShopProducts({
  categoryId,
  sort = "newest",
  filters = NO_FILTERS,
  offset,
  limit,
}: {
  categoryId?: string;
  sort?: ShopSort;
  filters?: ShopFilters;
  offset: number;
  limit: number;
}): Promise<ShopListing> {
  const skip = Math.max(0, Math.trunc(offset));
  const size = Math.min(PAGE_SIZE, Math.max(0, Math.trunc(limit)));
  const published: Prisma.ProductWhereInput = {
    status: "PUBLISHED",
    categoryId,
    AND: filterConditions(filters),
  };
  const inStock: Prisma.ProductWhereInput = { AND: [published, { variants: { some: AVAILABLE } }] };
  const soldOut: Prisma.ProductWhereInput = { AND: [published, { variants: { none: AVAILABLE } }] };

  // One snapshot: a sale between the queries must not move a product from one group to the other.
  return db.$transaction(
    async (tx) => {
      const sales = sort === "best-selling" ? await salesByProduct(tx, categoryId) : null;
      const total = await tx.product.count({ where: published });
      const available = await tx.product.count({ where: inStock });
      const first = skip < available ? await pageOf(tx, inStock, sort, sales, skip, size) : [];
      const rest = await pageOf(tx, soldOut, sort, sales, Math.max(0, skip - available), size - first.length);
      const products = [
        ...first.map((row) => toShopProduct(row, false)),
        ...rest.map((row) => toShopProduct(row, true)),
      ];
      return { products, total, hasMore: skip + products.length < total };
    },
    { isolationLevel: "RepeatableRead" },
  );
}

export type CategoryFilterOptions = {
  /** In the size list's order (FR-CAT-019). */
  sizes: string[];
  fits: { id: string; name: string }[];
};

const SIZE_ORDER: readonly string[] = [...SIZE_LISTS.Tops, ...SIZE_LISTS.Waist];

/**
 * What the Filter drawer offers for a category (FR-CAT-019, FR-CAT-010): the sizes and fits of its Published
 * products only. A size counts while some enabled variant has it. No colours, ever (DEC-037).
 */
export async function listCategoryFilterOptions(categoryId: string): Promise<CategoryFilterOptions> {
  const product: Prisma.ProductWhereInput = { categoryId, status: "PUBLISHED" };
  const [sizeValues, fits] = await Promise.all([
    db.productOptionValue.findMany({
      where: {
        productOption: { product, optionType: { key: SIZE_TYPE } },
        variants: { some: { variant: { enabled: true } } },
      },
      select: { label: true },
      distinct: ["label"],
    }),
    db.fit.findMany({
      where: { products: { some: product } },
      select: { id: true, name: true },
      orderBy: { nameLower: "asc" },
    }),
  ]);
  const rank = (label: string) => {
    const at = SIZE_ORDER.indexOf(label);
    return at === -1 ? SIZE_ORDER.length : at;
  };
  const sizes = sizeValues.map((v) => v.label).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  return { sizes, fits };
}
