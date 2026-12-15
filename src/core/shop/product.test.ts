import { afterAll, describe, expect, it } from "vitest";
import { applyStockMovement } from "../stock/apply-stock-movement";
import { createTestPhoto } from "../test/photo";
import { createTestProduct, deleteTestProducts, type TestProduct } from "../test/product";
import { testDb } from "../test/staff";
import { getShopProduct, isShopProductSlug } from "./product";

// The product page's data, on the real Postgres.

const products: string[] = [];

afterAll(async () => {
  await deleteTestProducts(products);
});

async function newProduct(opts: Parameters<typeof createTestProduct>[0] & { published?: boolean } = {}) {
  const product = await createTestProduct(opts);
  products.push(product.id);
  if (opts.published !== false) {
    await testDb().product.update({
      where: { id: product.id },
      data: { status: "PUBLISHED", publishedAt: new Date() },
    });
  }
  return product;
}

const variantOf = (product: TestProduct, colour: string, size: string) =>
  product.variants.find((v) => v.colour === colour && v.size === size)!;

async function setStock(variantId: string, stock: number) {
  await testDb().$transaction((tx) =>
    applyStockMovement(tx, { variantId, change: stock, reason: "INITIAL_IMPORT", staffId: null }),
  );
}

async function slugOf(product: TestProduct) {
  return (await testDb().product.findUniqueOrThrow({ where: { id: product.id } })).slug;
}

describe("getShopProduct", () => {
  it("FR-CAT-011: a Draft product and an unknown address give null", async () => {
    const draft = await newProduct({ published: false });
    expect(await getShopProduct(await slugOf(draft))).toBeNull();
    expect(await isShopProductSlug(await slugOf(draft))).toBe(false);
    expect(await getShopProduct("no-such-product-anywhere")).toBeNull();
    expect(await isShopProductSlug("no-such-product-anywhere")).toBe(false);
  });

  it("FR-CAT-005 FR-CAT-004: name, one price, fit and description", async () => {
    const product = await newProduct({ price: 2490 });
    await testDb().product.update({ where: { id: product.id }, data: { description: "Soft cotton." } });
    const shown = (await getShopProduct(await slugOf(product)))!;
    expect(await isShopProductSlug(shown.slug)).toBe(true);
    expect(shown).toMatchObject({ name: product.name, price: 2490, description: "Soft cotton." });
    expect(shown.fit.length).toBeGreaterThan(0);
  });

  it("FR-CAT-007: Black / M stock 0 and White / M stock 3 are marked per colour", async () => {
    const product = await newProduct({ sizes: ["M", "L"], colours: ["Black", "White"] });
    await setStock(variantOf(product, "White", "M").id, 3);
    await setStock(variantOf(product, "Black", "L").id, 1);
    const shown = (await getShopProduct(await slugOf(product)))!;

    const [black, white] = shown.colours;
    expect(black!.name).toBe("Black");
    expect(black!.sizes.map((s) => [s.label, s.soldOut])).toEqual([
      ["M", true],
      ["L", false],
    ]);
    expect(white!.sizes.map((s) => [s.label, s.soldOut])).toEqual([
      ["M", false],
      ["L", true],
    ]);
    expect(black!.soldOut).toBe(false);
    // The count is never sent to the browser.
    expect(JSON.stringify(shown)).not.toContain('"stock"');
  });

  it("FR-CAT-007: a colour with every size at stock 0 is sold out", async () => {
    const product = await newProduct({ sizes: ["M", "L"], colours: ["Black", "White"] });
    await setStock(variantOf(product, "White", "M").id, 2);
    const [black, white] = (await getShopProduct(await slugOf(product)))!.colours;
    expect(black!.soldOut).toBe(true);
    expect(white!.soldOut).toBe(false);
  });

  it("FR-CAT-008: each colour has its own photos; a colour with none has an empty list", async () => {
    const product = await newProduct({ colours: ["Black", "White"] });
    await createTestPhoto({ productId: product.id, colour: "White" });
    await createTestPhoto({ productId: product.id, colour: "White" });
    const [black, white] = (await getShopProduct(await slugOf(product)))!.colours;
    expect(black!.photos).toEqual([]);
    expect(white!.photos).toHaveLength(2);
    expect(white!.photos[0]).toMatchObject({ width: 1200, height: 1500 });
  });

  it("FR-CAT-006 FR-CAT-008: a switched-off size is not offered, a colour with no size left is not offered", async () => {
    const product = await newProduct({ sizes: ["M", "L"], colours: ["Black", "White"] });
    const db = testDb();
    await db.variant.update({ where: { id: variantOf(product, "Black", "M").id }, data: { enabled: false } });
    await db.variant.updateMany({
      where: { id: { in: [variantOf(product, "White", "M").id, variantOf(product, "White", "L").id] } },
      data: { enabled: false },
    });
    const { colours } = (await getShopProduct(await slugOf(product)))!;
    expect(colours.map((c) => c.name)).toEqual(["Black"]);
    expect(colours[0]!.sizes.map((s) => s.label)).toEqual(["L"]);
  });

  it("FR-CAT-009: the product's chart, else the category's, else none", async () => {
    const product = await newProduct();
    const slug = await slugOf(product);
    const db = testDb();
    expect((await getShopProduct(slug))!.sizeChart).toBeNull();

    await db.category.update({
      where: { id: product.categoryId },
      data: { sizeChartKey: "test/category-chart.png", sizeChartWidth: 1080, sizeChartHeight: 1350 },
    });
    expect((await getShopProduct(slug))!.sizeChart).toMatchObject({ width: 1080, height: 1350 });
    expect((await getShopProduct(slug))!.sizeChart!.url).toContain("category-chart");

    await db.product.update({
      where: { id: product.id },
      data: { sizeChartKey: "test/own-chart.png", sizeChartWidth: 900, sizeChartHeight: 900 },
    });
    const own = (await getShopProduct(slug))!.sizeChart!;
    expect(own).toMatchObject({ width: 900, height: 900 });
    expect(own.url).toContain("own-chart");
  });
});
