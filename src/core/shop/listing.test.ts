import { afterAll, describe, expect, it } from "vitest";
import { authorize } from "../auth/require-role";
import { publishProduct } from "../catalog/publish";
import { applyStockMovement } from "../stock/apply-stock-movement";
import { createTestCategory, deleteTestCategories } from "../test/category";
import { createTestOrder, deleteTestOrders } from "../test/order";
import { createTestPhoto } from "../test/photo";
import { createTestProduct, deleteTestProducts, type TestProduct } from "../test/product";
import { createTestSession, createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { getShopCategory } from "./categories";
import { listCategoryFilterOptions, listShopProducts, PAGE_SIZE } from "./listing";
import { NO_FILTERS, type ShopFilters } from "./query";

// The product listing customers see, on the real Postgres.

const products: string[] = [];
const categories: string[] = [];
const staff: string[] = [];
const orders: string[] = [];

afterAll(async () => {
  await deleteTestOrders(orders); // before the products: its lines point at their variants
  await deleteTestProducts(products);
  await deleteTestCategories(categories);
  await deleteTestStaff(staff);
});

async function newCategory() {
  const category = await createTestCategory();
  categories.push(category.id);
  return category;
}

/** A product moved into `categoryId`, Published unless `publishedAt` is null. */
async function newProduct(
  categoryId: string,
  opts: { publishedAt?: Date | null; sizes?: string[]; colours?: string[]; price?: number } = {},
): Promise<TestProduct> {
  const product = await createTestProduct(opts);
  products.push(product.id);
  const publishedAt = opts.publishedAt === undefined ? new Date() : opts.publishedAt;
  await testDb().product.update({
    where: { id: product.id },
    data: { categoryId, publishedAt, status: publishedAt ? "PUBLISHED" : "DRAFT" },
  });
  return product;
}

async function addStock(variantId: string, change = 1) {
  await testDb().$transaction((tx) =>
    applyStockMovement(tx, { variantId, change, reason: "INITIAL_IMPORT", staffId: null }),
  );
}

async function setSwatch(productId: string, colour: string, swatchHex: string | null) {
  await testDb().productOptionValue.updateMany({
    where: { label: colour, productOption: { productId } },
    data: { swatchHex },
  });
}

const day = (n: number) => new Date(Date.UTC(2026, 0, n));
const list = (categoryId: string, offset = 0) => listShopProducts({ categoryId, offset, limit: PAGE_SIZE });
const filtered = async (
  categoryId: string,
  filters: Partial<ShopFilters>,
  sort?: "price-asc" | "price-desc" | "best-selling",
) =>
  (
    await listShopProducts({
      categoryId,
      offset: 0,
      limit: PAGE_SIZE,
      sort,
      filters: { ...NO_FILTERS, ...filters },
    })
  ).products.map((p) => p.id);
const ids = async (categoryId: string) => (await list(categoryId)).products.map((p) => p.id);

async function only(categoryId: string) {
  const { products: found } = await list(categoryId);
  expect(found).toHaveLength(1);
  return found[0]!;
}

describe("listShopProducts", () => {
  it("FR-CAT-013 gives 24 of 30 Published products, then the other 6, and never a Draft", async () => {
    const category = await newCategory();
    const first = await newProduct(category.id, { publishedAt: day(1) });
    const { fitId } = first;
    const rest = await testDb().product.createManyAndReturn({
      data: Array.from({ length: 29 }, (_, i) => ({
        name: `Test paging ${category.id} ${i}`,
        slug: `test-paging-${category.id}-${i}`,
        categoryId: category.id,
        fitId,
        price: 1000,
        status: "PUBLISHED" as const,
        publishedAt: day(i + 2),
      })),
      select: { id: true },
    });
    products.push(...rest.map((p) => p.id));
    const draft = await newProduct(category.id, { publishedAt: null });

    const page1 = await list(category.id);
    expect(page1).toMatchObject({ total: 30, hasMore: true });
    expect(page1.products).toHaveLength(24);
    const page2 = await list(category.id, 24);
    expect(page2).toMatchObject({ total: 30, hasMore: false });
    expect(page2.products).toHaveLength(6);

    const seen = [...page1.products, ...page2.products].map((p) => p.id);
    expect(new Set(seen).size).toBe(30);
    expect(seen).not.toContain(draft.id);

    // Never more than 24 at once, whatever is asked for.
    expect(
      (await listShopProducts({ categoryId: category.id, offset: 0, limit: 500 })).products,
    ).toHaveLength(24);
  });

  it("FR-CAT-011 leaves out a Draft and lists it as soon as it is published", async () => {
    const category = await newCategory();
    const product = await newProduct(category.id, { publishedAt: null });
    await createTestPhoto({ productId: product.id });
    expect(await ids(category.id)).toEqual([]);

    const { id } = await createTestStaff();
    staff.push(id);
    const actor = await authorize(await createTestSession(id), "products.manage");
    expect(await publishProduct(actor, product.id)).toEqual({ ok: true });
    expect(await ids(category.id)).toEqual([product.id]);
  });

  it("FR-CAT-015 lists the newest publishedAt first", async () => {
    const category = await newCategory();
    const middle = await newProduct(category.id, { publishedAt: day(2) });
    const newest = await newProduct(category.id, { publishedAt: day(3) });
    const oldest = await newProduct(category.id, { publishedAt: day(1) });
    for (const product of [middle, newest, oldest]) await addStock(product.variants[0]!.id);

    expect(await ids(category.id)).toEqual([newest.id, middle.id, oldest.id]);
  });

  it("FR-CAT-018 marks a product with no stock in any enabled variant Sold out and lists it last", async () => {
    const category = await newCategory();
    // Newer than the one with stock, so only the Sold out rule puts them after it.
    const empty = await newProduct(category.id, { publishedAt: day(3), sizes: ["M", "L"] });
    const onlyDisabled = await newProduct(category.id, { publishedAt: day(2), sizes: ["M", "L"] });
    await addStock(onlyDisabled.variants[0]!.id, 4);
    await testDb().variant.update({ where: { id: onlyDisabled.variants[0]!.id }, data: { enabled: false } });
    const inStock = await newProduct(category.id, { publishedAt: day(1), sizes: ["M", "L"] });
    await addStock(inStock.variants[1]!.id);

    const { products: found } = await list(category.id);
    expect(found.map((p) => [p.id, p.soldOut])).toEqual([
      [inStock.id, false],
      [empty.id, true],
      [onlyDisabled.id, true],
    ]);

    // The split between the two groups holds across page borders.
    const page = (offset: number) => listShopProducts({ categoryId: category.id, offset, limit: 2 });
    expect((await page(0)).products.map((p) => p.id)).toEqual([inStock.id, empty.id]);
    expect((await page(2)).products.map((p) => p.id)).toEqual([onlyDisabled.id]);
  });

  it("FR-CAT-004 gives swatches only when every colour on the product has one (DEC-155)", async () => {
    const category = await newCategory();
    const product = await newProduct(category.id, { colours: ["Black", "White", "Sand"] });
    await setSwatch(product.id, "Black", "#000000");
    await setSwatch(product.id, "White", "#ffffff");
    expect(await only(category.id)).toMatchObject({ firstColour: "Black", colourCount: 3, swatches: null });

    await setSwatch(product.id, "Sand", "#d8c8a8");
    expect((await only(category.id)).swatches).toEqual(["#000000", "#ffffff", "#d8c8a8"]);

    // A colour with every variant switched off is not on the product.
    await testDb().variant.updateMany({
      where: { id: { in: product.variants.filter((v) => v.colour === "Black").map((v) => v.id) } },
      data: { enabled: false },
    });
    expect(await only(category.id)).toMatchObject({ firstColour: "White", colourCount: 2 });
  });

  it("FR-CAT-013 gives name, price, slug and the first colour's first and second photos", async () => {
    const category = await newCategory();
    const product = await newProduct(category.id, { colours: ["Black", "White"], price: 2490 });
    expect(await only(category.id)).toMatchObject({
      name: product.name,
      price: 2490,
      photoUrl: null,
      hoverPhotoUrl: null,
    });

    // The first colour has no photo: the next colour's photos are used (FR-CAT-008).
    const white = await createTestPhoto({ productId: product.id, colour: "White" });
    expect(await only(category.id)).toMatchObject({
      photoUrl: expect.stringContaining(white.storageKey),
      hoverPhotoUrl: null,
    });

    const first = await createTestPhoto({ productId: product.id, colour: "Black" });
    const second = await createTestPhoto({ productId: product.id, colour: "Black" });
    const card = await only(category.id);
    expect(card.photoUrl).toContain(first.storageKey);
    expect(card.hoverPhotoUrl).toContain(second.storageKey);
    expect(card.slug).toMatch(/^test-product-/);
  });
});

describe("listShopProducts filters (FR-CAT-014)", () => {
  it("FR-CAT-014 Size M and In stock only hides a product where M is sold out in every colour", async () => {
    const category = await newCategory();
    const soldOutM = await newProduct(category.id, { sizes: ["M", "L"], colours: ["Black", "White"] });
    const inStockM = await newProduct(category.id, { sizes: ["M", "L"], colours: ["Black", "White"] });
    const noM = await newProduct(category.id, { sizes: ["L"] });
    const variant = (p: TestProduct, size: string, colour: string) =>
      p.variants.find((v) => v.size === size && v.colour === colour)!.id;
    await addStock(variant(soldOutM, "L", "Black")); // in stock, but not in M
    await addStock(variant(inStockM, "M", "White")); // M in one colour only
    await addStock(variant(noM, "L", "Black"));

    const sizeM = { sizes: ["M"] };
    // Size alone matches a product that has M enabled in any colour, in stock or not.
    expect(new Set(await filtered(category.id, sizeM))).toEqual(new Set([soldOutM.id, inStockM.id]));
    expect(await filtered(category.id, { ...sizeM, inStockOnly: true })).toEqual([inStockM.id]);
    // In stock only on its own hides what has no stock anywhere.
    expect(await filtered(category.id, { inStockOnly: true })).toHaveLength(3);
    const empty = await newProduct(category.id);
    expect(await filtered(category.id, { inStockOnly: true })).not.toContain(empty.id);
  });

  it("FR-CAT-014 a size switched off in every colour does not match", async () => {
    const category = await newCategory();
    const product = await newProduct(category.id, { sizes: ["M", "L"] });
    await testDb().variant.updateMany({
      where: { id: { in: product.variants.filter((v) => v.size === "M").map((v) => v.id) } },
      data: { enabled: false },
    });
    expect(await filtered(category.id, { sizes: ["M"] })).toEqual([]);
    expect(await filtered(category.id, { sizes: ["L"] })).toEqual([product.id]);
  });

  it("FR-CAT-014 Fit = Slim lists only Slim products; S or M is OR, Size and Fit together is AND", async () => {
    const category = await newCategory();
    const slimS = await newProduct(category.id, { sizes: ["S"] });
    const regularM = await newProduct(category.id, { sizes: ["M"] });
    const slimL = await newProduct(category.id, { sizes: ["L"] });
    // Slim: the same fit on two products.
    await testDb().product.update({ where: { id: slimL.id }, data: { fitId: slimS.fitId } });
    const slim = [slimS.fitId];

    expect(new Set(await filtered(category.id, { fitIds: slim }))).toEqual(new Set([slimS.id, slimL.id]));
    expect(new Set(await filtered(category.id, { sizes: ["S", "M"] }))).toEqual(
      new Set([slimS.id, regularM.id]),
    );
    expect(new Set(await filtered(category.id, { fitIds: [slimS.fitId, regularM.fitId] }))).toEqual(
      new Set([slimS.id, regularM.id, slimL.id]),
    );
    expect(await filtered(category.id, { fitIds: slim, sizes: ["S", "M"] })).toEqual([slimS.id]);
  });

  it("FR-CAT-014 a price range of 2000 to 3000 keeps only products in that range, an empty box is ignored", async () => {
    const category = await newCategory();
    const p1500 = await newProduct(category.id, { price: 1500 });
    const p2000 = await newProduct(category.id, { price: 2000 });
    const p2500 = await newProduct(category.id, { price: 2500 });
    const p3000 = await newProduct(category.id, { price: 3000 });
    const p3500 = await newProduct(category.id, { price: 3500 });

    expect(new Set(await filtered(category.id, { minPrice: 2000, maxPrice: 3000 }))).toEqual(
      new Set([p2000.id, p2500.id, p3000.id]),
    );
    expect(new Set(await filtered(category.id, { minPrice: 3000 }))).toEqual(new Set([p3000.id, p3500.id]));
    expect(new Set(await filtered(category.id, { maxPrice: 2000 }))).toEqual(new Set([p1500.id, p2000.id]));
    expect(
      (
        await listShopProducts({
          categoryId: category.id,
          offset: 0,
          limit: 24,
          filters: { ...NO_FILTERS, minPrice: 2000, maxPrice: 3000 },
        })
      ).total,
    ).toBe(3);
  });

  it("FR-CAT-014 sold-out products stay last, in every sort", async () => {
    const category = await newCategory();
    const cheapSoldOut = await newProduct(category.id, { price: 1000 });
    const dear = await newProduct(category.id, { price: 4000 });
    const mid = await newProduct(category.id, { price: 2000 });
    await addStock(dear.variants[0]!.id);
    await addStock(mid.variants[0]!.id);
    expect(await filtered(category.id, {}, "price-asc")).toEqual([mid.id, dear.id, cheapSoldOut.id]);
    expect(await filtered(category.id, {}, "price-desc")).toEqual([dear.id, mid.id, cheapSoldOut.id]);
    expect((await filtered(category.id, {}, "best-selling")).at(-1)).toBe(cheapSoldOut.id);
  });
});

describe("listShopProducts Best selling (FR-CAT-015, DEC-185)", () => {
  const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);
  async function order(
    status: "PAID" | "PACKED" | "SHIPPED" | "DELIVERED" | "CANCELLED" | "AWAITING_PAYMENT" | "EXPIRED",
    paidAt: Date | undefined,
    lines: { variantId: string; quantity: number; removedQuantity?: number }[],
  ) {
    const created = await createTestOrder({ status, paidAt, lines });
    orders.push(created.id);
  }

  it("FR-CAT-015 counts only paid, non-cancelled orders of the last 90 days without removed items; ties fall back to Newest", async () => {
    const category = await newCategory();
    const make = async (day: number) => {
      const p = await newProduct(category.id, { publishedAt: new Date(Date.UTC(2026, 0, day)) });
      await addStock(p.variants[0]!.id, 100);
      return p;
    };
    const top = await make(1); // sells 5 in two counted orders (PAID, DELIVERED)
    const second = await make(2); // sells 3 of 4 (1 removed)
    const old = await make(3); // 4 sold, but 100 days ago
    const cancelled = await make(4); // 6 sold, cancelled
    const unpaid = await make(5); // 6 in an unpaid and an expired order
    const tieOld = await make(6); // no sales
    const tieNew = await make(7); // no sales, published later
    const v = (p: TestProduct) => p.variants[0]!.id;

    await order("PAID", daysAgo(1), [
      { variantId: v(top), quantity: 2 },
      { variantId: v(second), quantity: 4, removedQuantity: 1 },
    ]);
    await order("DELIVERED", daysAgo(89), [{ variantId: v(top), quantity: 3 }]);
    await order("SHIPPED", daysAgo(100), [{ variantId: v(old), quantity: 4 }]);
    await order("CANCELLED", daysAgo(2), [{ variantId: v(cancelled), quantity: 6 }]);
    await order("AWAITING_PAYMENT", undefined, [{ variantId: v(unpaid), quantity: 3 }]);
    await order("EXPIRED", undefined, [{ variantId: v(unpaid), quantity: 3 }]);

    // top (5), second (3); then everything else ties on 0 and goes newest first.
    expect(await filtered(category.id, {}, "best-selling")).toEqual([
      top.id,
      second.id,
      tieNew.id,
      tieOld.id,
      unpaid.id,
      cancelled.id,
      old.id,
    ]);
  });

  it("FR-CAT-015 with no orders every product ties and the sort is Newest", async () => {
    const category = await newCategory();
    const a = await newProduct(category.id, { publishedAt: new Date(Date.UTC(2026, 0, 1)) });
    const b = await newProduct(category.id, { publishedAt: new Date(Date.UTC(2026, 0, 2)) });
    for (const p of [a, b]) await addStock(p.variants[0]!.id);
    expect(await filtered(category.id, {}, "best-selling")).toEqual([b.id, a.id]);
  });
});

describe("listCategoryFilterOptions (FR-CAT-019, FR-CAT-010)", () => {
  it("FR-CAT-019 the pants page offers waist numbers, only the ones its Published products use, in list order", async () => {
    const pants = await createTestCategory({ sizeList: "Waist" });
    categories.push(pants.id);
    await newProduct(pants.id, { sizes: ["32", "30"] });
    await newProduct(pants.id, { sizes: ["38", "30"] });
    await newProduct(pants.id, { sizes: ["28"], publishedAt: null }); // a Draft: not offered
    expect((await listCategoryFilterOptions(pants.id)).sizes).toEqual(["30", "32", "38"]);
  });

  it("FR-CAT-019 a tops page offers letters in list order, FR-CAT-010 fits only of Published products", async () => {
    const category = await newCategory();
    const a = await newProduct(category.id, { sizes: ["XL", "S"] });
    await newProduct(category.id, { sizes: ["M"] });
    const draft = await newProduct(category.id, { sizes: ["XS"], publishedAt: null });
    const options = await listCategoryFilterOptions(category.id);
    expect(options.sizes).toEqual(["S", "M", "XL"]);
    expect(options.fits.map((f) => f.id)).toContain(a.fitId);
    expect(options.fits.map((f) => f.id)).not.toContain(draft.fitId);
    expect(options.fits).toHaveLength(2);
  });
});

describe("getShopCategory", () => {
  it("FR-CAT-013 finds a category by its slug, also one with nothing published, else null", async () => {
    const category = await newCategory();
    const { slug } = await testDb().category.findUniqueOrThrow({ where: { id: category.id } });
    expect(await getShopCategory(slug)).toEqual({ id: category.id, name: category.name, slug });
    expect(await getShopCategory(`${slug}-nope`)).toBeNull();
  });
});
