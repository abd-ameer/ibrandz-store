import { afterAll, describe, expect, it } from "vitest";
import { authorize } from "../auth/require-role";
import { publishProduct } from "../catalog/publish";
import { applyStockMovement } from "../stock/apply-stock-movement";
import { createTestCategory, deleteTestCategories } from "../test/category";
import { createTestPhoto } from "../test/photo";
import { createTestProduct, deleteTestProducts, type TestProduct } from "../test/product";
import { createTestSession, createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { getShopCategory } from "./categories";
import { listShopProducts, PAGE_SIZE } from "./listing";

// The product listing customers see, on the real Postgres.

const products: string[] = [];
const categories: string[] = [];
const staff: string[] = [];

afterAll(async () => {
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

describe("getShopCategory", () => {
  it("FR-CAT-013 finds a category by its slug, also one with nothing published, else null", async () => {
    const category = await newCategory();
    const { slug } = await testDb().category.findUniqueOrThrow({ where: { id: category.id } });
    expect(await getShopCategory(slug)).toEqual({ id: category.id, name: category.name, slug });
    expect(await getShopCategory(`${slug}-nope`)).toBeNull();
  });
});
