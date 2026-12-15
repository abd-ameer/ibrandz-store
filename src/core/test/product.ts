// Test fixture: products with sizes, colours and variants (FR-CAT-006). Works in Vitest and Playwright
// (uses testDb(), not the app's `db`). Every variant has stock 0.
import { randomBytes } from "node:crypto";
import { ensureColourType, SIZE_TYPE } from "../catalog/option-types";
import { buildSku, colourCode } from "../catalog/sku";
import { createTestCategory, deleteTestCategories } from "./category";
import { createTestFit, deleteTestFits } from "./fit";
import { testDb } from "./staff";

export type TestProduct = {
  id: string;
  name: string;
  categoryId: string;
  fitId: string;
  variants: { id: string; sku: string; size: string; colour: string }[];
};

/** The category and fit each createTestProduct() made, so deleteTestProducts() removes them too. */
const made = new Map<string, { categoryId: string; fitId: string }>();

/** A Draft product in its own Tops category and fit, with one variant per size and colour. */
export async function createTestProduct(
  opts: { sizes?: string[]; colours?: string[]; price?: number } = {},
): Promise<TestProduct> {
  const db = testDb();
  const sizes = opts.sizes ?? ["M"];
  const colours = opts.colours ?? ["Black"];
  const colourType = await ensureColourType(db);
  const category = await createTestCategory(); // also creates the size type and lists
  const fit = await createTestFit();
  const sizeType = await db.optionType.findUniqueOrThrow({ where: { key: SIZE_TYPE } });
  const tag = randomBytes(6).toString("hex");
  const product = await db.product.create({
    data: {
      name: `Test product ${tag}`,
      slug: `test-product-${tag}`,
      categoryId: category.id,
      fitId: fit.id,
      price: opts.price ?? 1000,
    },
  });
  made.set(product.id, { categoryId: category.id, fitId: fit.id });

  const colourOption = await db.productOption.create({
    data: { productId: product.id, optionTypeId: colourType.id, position: 0 },
  });
  const sizeOption = await db.productOption.create({
    data: { productId: product.id, optionTypeId: sizeType.id, position: 1 },
  });
  const sizeValues = [];
  for (const [position, label] of sizes.entries()) {
    sizeValues.push(
      await db.productOptionValue.create({
        data: { productOptionId: sizeOption.id, label, code: label, position },
      }),
    );
  }
  const variants: TestProduct["variants"] = [];
  const codes: string[] = [];
  for (const [position, label] of colours.entries()) {
    const code = colourCode(label, codes);
    codes.push(code);
    const colour = await db.productOptionValue.create({
      data: { productOptionId: colourOption.id, label, code, position },
    });
    for (const size of sizeValues) {
      const variant = await db.variant.create({
        data: {
          productId: product.id,
          sku: buildSku(category.code, product.productNo, [
            { code, typePosition: colourType.position },
            { code: size.code, typePosition: sizeType.position },
          ]),
          optionValues: { create: [{ optionValueId: colour.id }, { optionValueId: size.id }] },
        },
      });
      variants.push({ id: variant.id, sku: variant.sku, size: size.label, colour: label });
    }
  }
  return { id: product.id, name: product.name, categoryId: category.id, fitId: fit.id, variants };
}

/**
 * Removes products (from createTestProduct() or createProduct()) with their variants, alerts, shop sales, stock receipts, options, price changes
 * and audit rows, then the categories and fits createTestProduct() made. Call before deleteTestCategories().
 */
export async function deleteTestProducts(ids: string[] = [...made.keys()]): Promise<void> {
  if (ids.length === 0) return;
  const db = testDb();
  const where = { productId: { in: ids } };
  const variantIds = (await db.variant.findMany({ where, select: { id: true } })).map((v) => v.id);
  await db.alert.deleteMany({ where: { variantId: { in: variantIds } } });
  // Shop sales (FR-INV-003) with lines on these variants, with their audit rows.
  const saleIds = [
    ...new Set(
      (
        await db.shopSaleLine.findMany({
          where: { variantId: { in: variantIds } },
          select: { shopSaleId: true },
        })
      ).map((l) => l.shopSaleId),
    ),
  ];
  await db.shopSaleLine.deleteMany({ where: { variantId: { in: variantIds } } });
  const emptySales = { id: { in: saleIds }, lines: { none: {} } };
  const emptySaleIds = (await db.shopSale.findMany({ where: emptySales, select: { id: true } })).map(
    (s) => s.id,
  );
  await db.auditLog.deleteMany({ where: { entityType: "ShopSale", entityId: { in: emptySaleIds } } });
  await db.shopSale.deleteMany({ where: { id: { in: emptySaleIds } } });
  await db.auditLog.deleteMany({ where: { entityType: "Variant", entityId: { in: variantIds } } });
  // Stock receipts (FR-INV-007) left with no movements once these are gone, with their audit rows.
  const receiptIds = [
    ...new Set(
      (
        await db.stockMovement.findMany({
          where: { variant: where, receiptId: { not: null } },
          select: { receiptId: true },
        })
      ).map((m) => m.receiptId!),
    ),
  ];
  await db.stockMovement.deleteMany({ where: { variant: where } });
  const emptyReceiptIds = (
    await db.stockReceipt.findMany({
      where: { id: { in: receiptIds }, movements: { none: {} } },
      select: { id: true },
    })
  ).map((r) => r.id);
  await db.auditLog.deleteMany({ where: { entityType: "StockReceipt", entityId: { in: emptyReceiptIds } } });
  await db.stockReceipt.deleteMany({ where: { id: { in: emptyReceiptIds } } });
  await db.variantOptionValue.deleteMany({ where: { variant: where } });
  await db.variant.deleteMany({ where });
  await db.productPhoto.deleteMany({ where });
  await db.productOptionValue.deleteMany({ where: { productOption: where } });
  await db.productOption.deleteMany({ where });
  await db.priceChange.deleteMany({ where });
  await db.auditLog.deleteMany({ where: { entityType: "Product", entityId: { in: ids } } });
  await db.product.deleteMany({ where: { id: { in: ids } } });
  const owned = ids.flatMap((id) => made.get(id) ?? []);
  ids.forEach((id) => made.delete(id));
  await deleteTestCategories(owned.map((o) => o.categoryId));
  await deleteTestFits(owned.map((o) => o.fitId));
}
