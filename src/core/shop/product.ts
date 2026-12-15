import "server-only";
import { COLOUR_TYPE, SIZE_TYPE } from "../catalog/option-types";
import { sizeChartFor } from "../catalog/size-charts";
import { db } from "../db";
import type { Prisma } from "../generated/prisma/client";
import { storage } from "../storage";

// One product as the customer sees it (FR-CAT-004 to 009, 011). Only a Published product is ever returned
// (FR-CAT-011). Public data, so no role check. Stock and price are read on every call: never wrap this in
// "use cache" (architecture §5).

export type ShopPhoto = { url: string; width: number; height: number };

export type ShopSize = {
  variantId: string;
  label: string;
  /** Stock 0 (FR-CAT-007): shown as Sold out, never offered for the cart. The count itself stays on the server. */
  soldOut: boolean;
};

export type ShopColour = {
  id: string;
  name: string;
  /** The colour's own photos in order (FR-CAT-008). Empty: the page shows the plain box (DEC-181). */
  photos: ShopPhoto[];
  /** Sizes switched on for this colour, in the list's order (FR-CAT-006, FR-CAT-019). */
  sizes: ShopSize[];
  /** Every size is sold out (11 §6.5). */
  soldOut: boolean;
};

export type ShopProductDetail = {
  id: string;
  name: string;
  slug: string;
  price: number; // one price for every variant (FR-CAT-005)
  fit: string;
  description: string | null;
  /** The product's own size chart, else its category's, else null: hide the link (FR-CAT-009). */
  sizeChart: { url: string; width: number; height: number } | null;
  /** Colours with at least one switched-on size, in the order staff set. */
  colours: ShopColour[];
};

const SELECT = {
  id: true,
  name: true,
  slug: true,
  price: true,
  description: true,
  fit: { select: { name: true } },
  sizeChartKey: true,
  sizeChartWidth: true,
  sizeChartHeight: true,
  category: { select: { sizeChartKey: true, sizeChartWidth: true, sizeChartHeight: true } },
  options: {
    where: { optionType: { key: COLOUR_TYPE } },
    select: {
      values: {
        select: {
          id: true,
          label: true,
          photos: {
            select: { storageKey: true, width: true, height: true },
            orderBy: [{ position: "asc" }, { createdAt: "asc" }],
          },
        },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      },
    },
  },
  // FR-CAT-006: a switched-off combination is not on the site at all.
  variants: {
    where: { enabled: true },
    select: {
      id: true,
      stock: true,
      optionValues: {
        select: {
          optionValue: {
            select: {
              id: true,
              label: true,
              position: true,
              productOption: { select: { optionType: { select: { key: true } } } },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.ProductSelect;

/** The Published product behind a page address. Null: a Draft or unknown address (FR-CAT-011). */
export async function getShopProduct(slug: string): Promise<ShopProductDetail | null> {
  const row = await db.product.findFirst({ where: { slug, status: "PUBLISHED" }, select: SELECT });
  if (!row) return null;

  // Group the switched-on variants by their colour, each with its size.
  const sizesByColour = new Map<string, (ShopSize & { position: number })[]>();
  for (const variant of row.variants) {
    const parts = variant.optionValues.map((o) => o.optionValue);
    const colour = parts.find((p) => p.productOption.optionType.key === COLOUR_TYPE);
    const size = parts.find((p) => p.productOption.optionType.key === SIZE_TYPE);
    if (!colour || !size) continue;
    const sizes = sizesByColour.get(colour.id) ?? [];
    sizes.push({
      variantId: variant.id,
      label: size.label,
      soldOut: variant.stock <= 0,
      position: size.position,
    });
    sizesByColour.set(colour.id, sizes);
  }

  const colours = row.options
    .flatMap((o) => o.values)
    .flatMap((value): ShopColour[] => {
      const sizes = (sizesByColour.get(value.id) ?? []).sort((a, b) => a.position - b.position);
      if (sizes.length === 0) return [];
      return [
        {
          id: value.id,
          name: value.label,
          photos: value.photos.map((p) => ({
            url: storage().url(p.storageKey),
            width: p.width,
            height: p.height,
          })),
          sizes: sizes.map(({ variantId, label, soldOut }) => ({ variantId, label, soldOut })),
          soldOut: sizes.every((s) => s.soldOut),
        },
      ];
    });

  const chart = sizeChartFor(row);
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    price: row.price,
    fit: row.fit.name,
    description: row.description,
    sizeChart: chart && { url: storage().url(chart.key), width: chart.width, height: chart.height },
    colours,
  };
}

/** Is there a Published product at this address? For the proxy's real 404 (src/proxy.ts). */
export async function isShopProductSlug(slug: string): Promise<boolean> {
  return (await db.product.count({ where: { slug, status: "PUBLISHED" } })) > 0;
}
