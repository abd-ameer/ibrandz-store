// Test fixture: one product with one variant and a chosen starting stock (FR-INV-001, FR-INV-002).
// Works in Vitest and Playwright (uses testDb(), not the app's `db`).
// The starting stock goes through applyStockMovement() as INITIAL_IMPORT, so fixtures keep invariant 2 too.
import { randomBytes } from "node:crypto";
import { applyStockMovement } from "../stock/apply-stock-movement";
import { testDb } from "./staff";

export type TestVariant = { id: string; productId: string; sku: string };

let shared: Promise<{ categoryId: string; fitId: string }> | undefined;

/** Reference rows every test product hangs off. Created once and kept (only test databases have them). */
function sharedRows(): Promise<{ categoryId: string; fitId: string }> {
  shared ??= (async () => {
    const db = testDb();
    const optionType = await db.optionType.upsert({
      where: { key: "test-size" },
      update: {},
      create: { key: "test-size", name: "Test size" },
    });
    const preset = await db.optionPreset.upsert({
      where: { name: "Test preset" },
      update: {},
      create: { name: "Test preset", optionTypeId: optionType.id },
    });
    const category = await db.category.upsert({
      where: { slug: "test-fixture-category" },
      update: {},
      create: {
        name: "Test fixture category",
        nameLower: "test fixture category",
        slug: "test-fixture-category",
        code: "ZZT",
        sizePresetId: preset.id,
      },
    });
    const fit = await db.fit.upsert({
      where: { nameLower: "test fixture fit" },
      update: {},
      create: { name: "Test fixture fit", nameLower: "test fixture fit" },
    });
    return { categoryId: category.id, fitId: fit.id };
  })();
  return shared;
}

/** Creates a Draft product with one variant holding `stock` pieces (default 0). */
export async function createTestVariant(opts: { stock?: number } = {}): Promise<TestVariant> {
  const db = testDb();
  const { categoryId, fitId } = await sharedRows();
  const tag = randomBytes(6).toString("hex");
  const product = await db.product.create({
    data: { name: `Test product ${tag}`, slug: `test-product-${tag}`, categoryId, fitId, price: 1000 },
  });
  const variant = await db.variant.create({
    data: { productId: product.id, sku: `TST-${tag.toUpperCase()}` },
  });
  const stock = opts.stock ?? 0;
  if (stock > 0) {
    await db.$transaction((tx) =>
      applyStockMovement(tx, {
        variantId: variant.id,
        change: stock,
        reason: "INITIAL_IMPORT",
        staffId: null,
      }),
    );
  }
  return { id: variant.id, productId: product.id, sku: variant.sku };
}

/** Removes test variants, their movements and their products. */
export async function deleteTestVariants(variants: TestVariant[]): Promise<void> {
  if (variants.length === 0) return;
  const db = testDb();
  const ids = variants.map((v) => v.id);
  await db.stockMovement.deleteMany({ where: { variantId: { in: ids } } });
  await db.variant.deleteMany({ where: { id: { in: ids } } });
  await db.product.deleteMany({ where: { id: { in: variants.map((v) => v.productId) } } });
}
