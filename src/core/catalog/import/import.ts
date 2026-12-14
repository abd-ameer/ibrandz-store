import "server-only";
import type { Prisma } from "../../generated/prisma/client";
import { applyStockMovement } from "../../stock/apply-stock-movement";
import { findOrCreateFit } from "../fits";
import { COLOUR_TYPE, SIZE_TYPE } from "../option-types";
import { createProduct } from "../products";
import { checkImportRows, type ImportProduct, type ImportRow, type RefusedRow } from "./check";

// FR-INV-011: loads checked sheet rows as Draft products (DEC-150). Products are made by createProduct()
// as "system"; the starting stock goes in with applyStockMovement() (INITIAL_IMPORT, staff null = System)
// in the same transaction as the product (invariant 2). A colour and size with no row is switched off
// (DEC-183, FR-CAT-006). Meant for a clean database: a second run adds the products again.

export type LoadedProduct = {
  id: string;
  name: string;
  category: string;
  fit: string;
  price: number;
  variants: number;
  pieces: number;
  rows: number[];
  /** "White / L": combinations the product got but the sheet has no row for, switched off (DEC-183). */
  switchedOff: string[];
};

export type ImportReport = {
  loaded: LoadedProduct[];
  refused: RefusedRow[];
  /** Fits the import created (DEC-176), as written in the sheet. */
  fitsCreated: string[];
};

/** The variants of a product with their colour and size labels. */
async function variantsOf(tx: Prisma.TransactionClient, productId: string) {
  const variants = await tx.variant.findMany({
    where: { productId },
    select: {
      id: true,
      optionValues: {
        select: { optionValue: { select: { label: true, productOption: { select: { optionType: true } } } } },
      },
    },
  });
  return variants.map((v) => {
    const label = (type: string) =>
      v.optionValues.find((o) => o.optionValue.productOption.optionType.key === type)?.optionValue.label ??
      "";
    return { id: v.id, colour: label(COLOUR_TYPE), size: label(SIZE_TYPE) };
  });
}

const variantKey = (colour: string, size: string) => `${colour.toLowerCase()}|${size}`;

function refuseAll(product: ImportProduct, reason: string): RefusedRow[] {
  return product.rows.map((row) => ({ row, product: product.name, reason }));
}

/**
 * Checks the rows (checkImportRows()) and loads every product whose rows all passed. A product the
 * database refuses is reported like a refused row, with all its rows.
 */
export async function importProducts(rows: readonly ImportRow[]): Promise<ImportReport> {
  const { products, refused } = await checkImportRows(rows);
  const loaded: LoadedProduct[] = [];
  const fitsCreated: string[] = [];

  for (const product of products) {
    const fit = await findOrCreateFit(product.fit);
    if (!fit.ok) {
      refused.push(...refuseAll(product, fit.error));
      continue;
    }
    if (fit.created) fitsCreated.push(fit.name);

    const quantities = new Map(product.variants.map((v) => [variantKey(v.colour, v.size), v.quantity]));
    let summary = { variants: 0, switchedOff: [] as string[] };
    const result = await createProduct(
      "system",
      {
        name: product.name,
        categoryId: product.categoryId,
        fitId: fit.id,
        price: product.price,
        sizes: product.sizes,
        colours: product.colours.map((name) => ({ name })),
      },
      {
        onCreated: async (tx, productId) => {
          const variants = await variantsOf(tx, productId);
          summary = { variants: variants.length, switchedOff: [] };
          const off: string[] = [];
          for (const variant of variants) {
            const quantity = quantities.get(variantKey(variant.colour, variant.size));
            if (quantity === undefined) {
              off.push(variant.id);
              summary.switchedOff.push(`${variant.colour} / ${variant.size}`);
            }
            // No row, or quantity 0 (stays on, shows Sold out): the variant starts at 0, no movement.
            if (!quantity) continue;
            await applyStockMovement(tx, {
              variantId: variant.id,
              change: quantity,
              reason: "INITIAL_IMPORT",
              staffId: null,
            });
          }
          // Every colour and size has a row, so each keeps at least one switched-on variant.
          await tx.variant.updateMany({ where: { id: { in: off } }, data: { enabled: false } });
        },
      },
    );
    if (!result.ok) {
      refused.push(...refuseAll(product, Object.values(result.errors).join(" ")));
      continue;
    }
    loaded.push({
      id: result.id,
      name: product.name,
      category: product.category,
      fit: fit.name,
      price: product.price,
      variants: summary.variants,
      pieces: product.variants.reduce((sum, v) => sum + v.quantity, 0),
      rows: product.rows,
      switchedOff: summary.switchedOff,
    });
  }

  refused.sort((a, b) => a.row - b.row);
  return { loaded, refused, fitsCreated };
}
