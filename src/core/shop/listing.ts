import "server-only";
import { COLOUR_TYPE } from "../catalog/option-types";
import { listingPhotoFor } from "../catalog/photos";
import { db } from "../db";
import type { Prisma } from "../generated/prisma/client";
import { storage } from "../storage";

// The products customers see (FR-CAT-013). Only Published ones, ever (FR-CAT-011). Public data, so no role
// check. Stock and price are read on every call: never wrap this in "use cache" (architecture §5).

/** No more than this many are loaded at once (FR-CAT-013). */
export const PAGE_SIZE = 24;

export type ShopSort = "newest"; // p3a-04 adds the other sorts of FR-CAT-015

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
const ORDER: Record<ShopSort, Prisma.ProductOrderByWithRelationInput[]> = {
  newest: [{ publishedAt: { sort: "desc", nulls: "last" } }, { productNo: "desc" }],
};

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

/**
 * One page of Published products: those with stock first, then the sold-out ones, each group in the chosen
 * order. Without `categoryId` it lists the whole shop. `limit` is capped at PAGE_SIZE.
 */
export async function listShopProducts({
  categoryId,
  sort = "newest",
  offset,
  limit,
}: {
  categoryId?: string;
  sort?: ShopSort;
  offset: number;
  limit: number;
}): Promise<ShopListing> {
  const skip = Math.max(0, Math.trunc(offset));
  const size = Math.min(PAGE_SIZE, Math.max(0, Math.trunc(limit)));
  const published: Prisma.ProductWhereInput = { status: "PUBLISHED", categoryId };
  const inStock: Prisma.ProductWhereInput = { ...published, variants: { some: AVAILABLE } };
  const soldOut: Prisma.ProductWhereInput = { ...published, variants: { none: AVAILABLE } };
  const orderBy = ORDER[sort];

  // One snapshot: a sale between the queries must not move a product from one group to the other.
  return db.$transaction(
    async (tx) => {
      const total = await tx.product.count({ where: published });
      const available = await tx.product.count({ where: inStock });
      const first =
        skip < available
          ? await tx.product.findMany({ where: inStock, select: SELECT, orderBy, skip, take: size })
          : [];
      const rest =
        first.length < size
          ? await tx.product.findMany({
              where: soldOut,
              select: SELECT,
              orderBy,
              skip: Math.max(0, skip - available),
              take: size - first.length,
            })
          : [];
      const products = [
        ...first.map((row) => toShopProduct(row, false)),
        ...rest.map((row) => toShopProduct(row, true)),
      ];
      return { products, total, hasMore: skip + products.length < total };
    },
    { isolationLevel: "RepeatableRead" },
  );
}
