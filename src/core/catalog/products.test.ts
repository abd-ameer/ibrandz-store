import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { authorize } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { createTestCategory, deleteTestCategories, type TestCategory } from "../test/category";
import { createTestFit, deleteTestFits } from "../test/fit";
import { createTestProduct, deleteTestProducts } from "../test/product";
import { createTestSession, createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { renameCategory } from "./categories";
import { ensureColourType } from "./option-types";
import {
  createProduct,
  getProduct,
  getProductFormChoices,
  listProducts,
  setVariantEnabled,
  updateProduct,
  type ProductDetail,
  type ProductInput,
} from "./products";

// Products, sizes, colours and SKUs on the real Postgres.

const products: string[] = [];
const staff: string[] = [];
let actor: SessionStaff;
let tops: TestCategory;
let waist: TestCategory;
let fitId: string;

beforeAll(async () => {
  const { id } = await createTestStaff();
  staff.push(id);
  actor = await authorize(await createTestSession(id), "products.manage");
  await ensureColourType(testDb());
  tops = await createTestCategory({ sizeList: "Tops" });
  waist = await createTestCategory({ sizeList: "Waist" });
  fitId = (await createTestFit()).id;
});

afterAll(async () => {
  await deleteTestProducts(products);
  await deleteTestProducts(); // the createTestProduct() ones
  await deleteTestCategories([tops.id, waist.id]);
  await deleteTestFits([fitId]);
  await deleteTestStaff(staff);
});

const input = (over: Partial<ProductInput> = {}): ProductInput => ({
  name: `Test tee ${randomBytes(4).toString("hex")}`,
  categoryId: tops.id,
  fitId,
  price: "2490",
  description: "",
  sizes: ["M", "L"],
  colours: [{ name: "Black" }],
  ...over,
});

async function create(over: Partial<ProductInput> = {}, by: SessionStaff | "system" = actor) {
  const data = input(over);
  const result = await createProduct(by, data);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  products.push(result.id);
  return { id: result.id, data };
}

async function get(id: string): Promise<ProductDetail> {
  const product = await getProduct(actor, id);
  if (!product) throw new Error("no product");
  return product;
}

/** The saved form of a product, to change one thing and save it again. */
async function formOf(id: string): Promise<ProductInput> {
  const p = await get(id);
  return {
    name: p.name,
    categoryId: p.categoryId,
    fitId: p.fitId,
    price: p.price,
    description: p.description,
    sizes: p.sizes,
    colours: p.colours,
  };
}

async function save(id: string, over: Partial<ProductInput>) {
  const result = await updateProduct(actor, id, { ...(await formOf(id)), ...over });
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
}

const variant = async (id: string, label: string) => {
  const found = (await get(id)).variants.find((v) => v.label === label);
  if (!found) throw new Error(`no variant ${label}`);
  return found;
};

const enabled = async (id: string) =>
  (await get(id)).variants
    .filter((v) => v.enabled)
    .map((v) => v.label)
    .sort();

describe("FR-CAT-004 product fields", () => {
  it("FR-CAT-004: missing name, category, fit, price, sizes and colours each get a message", async () => {
    const result = await createProduct(actor, {
      name: "  ",
      categoryId: "",
      fitId: "",
      price: "",
      sizes: [],
      colours: [],
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(
      ["categoryId", "colours", "fitId", "name", "price", "sizes"].sort(),
    );
  });

  it.each(["0", "-5", "24.90", "abc", 0, 2.5, "3000000000"])(
    "FR-CAT-004: a price of %s is refused",
    async (price) => {
      const data = input({ price });
      const result = await createProduct(actor, data);
      expect(result.ok ? {} : result.errors).toHaveProperty("price");
      expect(await testDb().product.count({ where: { name: data.name } })).toBe(0);
    },
  );

  it("FR-CAT-004: name over 100, description over 1,000 and a bad swatch are refused", async () => {
    const result = await createProduct(
      actor,
      input({
        name: "a".repeat(101),
        description: "a".repeat(1001),
        colours: [{ name: "Black", swatchHex: "black" }],
      }),
    );
    expect(result.ok ? {} : result.errors).toMatchObject({
      name: expect.any(String),
      description: expect.any(String),
      colours: expect.any(String),
    });
  });

  it("FR-CAT-004: a category or fit that no longer exists is refused", async () => {
    const result = await createProduct(actor, input({ categoryId: "nope", fitId: "nope" }));
    expect(result.ok ? {} : result.errors).toMatchObject({
      categoryId: expect.any(String),
      fitId: expect.any(String),
    });
  });

  it("FR-CAT-004: two colours cannot share a name", async () => {
    const result = await createProduct(actor, input({ colours: [{ name: "Red" }, { name: "red " }] }));
    expect(result.ok ? {} : result.errors).toHaveProperty("colours");
  });

  it("FR-CAT-004: fields and optional swatch colours are saved and listed", async () => {
    const { id, data } = await create({
      description: "Soft cotton.\r\nRound neck.",
      colours: [{ name: "Black", swatchHex: "#141414" }, { name: "Red" }],
    });
    const product = await get(id);
    expect(product).toMatchObject({
      name: data.name,
      price: 2490,
      description: "Soft cotton.\nRound neck.",
      sizes: ["M", "L"],
    });
    expect(product.colours.map((c) => [c.name, c.swatchHex])).toEqual([
      ["Black", "#141414"],
      ["Red", null],
    ]);
    expect((await listProducts(actor)).find((p) => p.id === id)).toMatchObject({
      name: data.name,
      category: tops.name,
      price: 2490,
      status: "DRAFT",
    });
  });

  it("FR-CAT-011: a new product is saved as Draft, also when the system creates it", async () => {
    const { id } = await create({}, "system");
    expect((await get(id)).status).toBe("DRAFT");
  });
});

describe("FR-CAT-019 size lists", () => {
  it("FR-CAT-019: Tops categories offer XS to 4XL, Waist categories 28 to 38", async () => {
    const { categories } = await getProductFormChoices(actor);
    expect(categories.find((c) => c.id === tops.id)?.sizes).toEqual([
      "XS",
      "S",
      "M",
      "L",
      "XL",
      "XXL",
      "3XL",
      "4XL",
    ]);
    expect(categories.find((c) => c.id === waist.id)?.sizes).toEqual(
      Array.from({ length: 11 }, (_, i) => String(28 + i)),
    );
  });

  it("FR-CAT-019: a size outside the category's list is refused", async () => {
    const result = await createProduct(actor, input({ sizes: ["M", "32"] }));
    expect(result.ok ? {} : result.errors).toHaveProperty("sizes");
  });

  it("FR-CAT-019: sizes are kept in list order", async () => {
    const { id } = await create({ sizes: ["XL", "S", "M"] });
    expect((await get(id)).sizes).toEqual(["S", "M", "XL"]);
  });
});

describe("FR-CAT-006 variants are size x colour", () => {
  it("FR-CAT-006: 2 colours x 3 sizes make 6 variants with stock 0 and no stock movement", async () => {
    const { id } = await create({ sizes: ["S", "M", "L"], colours: [{ name: "Black" }, { name: "Red" }] });
    const rows = await testDb().variant.findMany({
      where: { productId: id },
      select: { stock: true, enabled: true, _count: { select: { movements: true } } },
    });
    expect(rows).toHaveLength(6);
    expect(rows.every((v) => v.enabled && v.stock === 0 && v._count.movements === 0)).toBe(true);
  });

  it("FR-CAT-006: a switched-off variant stays in the database with enabled false", async () => {
    const { id } = await create({ colours: [{ name: "Black" }, { name: "Red" }] });
    const target = await variant(id, "Red / L");
    expect(await setVariantEnabled(actor, target.id, false)).toEqual({ ok: true, productId: id });
    expect(await testDb().variant.findUnique({ where: { id: target.id } })).toMatchObject({
      enabled: false,
    });
    await save(id, {}); // saving the form again leaves it off
    expect(await enabled(id)).toEqual(["Black / L", "Black / M", "Red / M"]);
    await setVariantEnabled(actor, target.id, true);
    expect(await enabled(id)).toHaveLength(4);
  });

  it("FR-CAT-006: adding a size or colour creates only the missing variants", async () => {
    const { id } = await create({ sizes: ["M"] });
    const first = await variant(id, "Black / M");
    await save(id, { sizes: ["M", "L"], colours: [...(await get(id)).colours, { name: "Red" }] });
    expect(await enabled(id)).toEqual(["Black / L", "Black / M", "Red / L", "Red / M"]);
    expect((await variant(id, "Black / M")).id).toBe(first.id);
  });

  it("FR-CAT-006: removing a size or colour switches its variants off; adding it back reuses them", async () => {
    const { id } = await create({ colours: [{ name: "Black" }, { name: "Red" }] });
    const before = (await get(id)).variants.map((v) => v.sku).sort();
    const colours = (await get(id)).colours;

    await save(id, { sizes: ["M"], colours: colours.filter((c) => c.name === "Black") });
    expect(await enabled(id)).toEqual(["Black / M"]);
    expect((await get(id)).variants).toHaveLength(4);
    expect((await get(id)).sizes).toEqual(["M"]);

    await save(id, { sizes: ["M", "L"], colours: [...(await get(id)).colours, { name: "red" }] });
    expect(await enabled(id)).toHaveLength(4);
    expect((await get(id)).variants.map((v) => v.sku).sort()).toEqual(before);
  });

  it("FR-CAT-006: a size from the old category's list cannot be switched on after a move", async () => {
    const { id } = await create({ sizes: ["M"] });
    const old = await variant(id, "Black / M");
    await save(id, { categoryId: waist.id, sizes: ["32"] });
    expect(await enabled(id)).toEqual(["Black / 32"]);
    expect((await setVariantEnabled(actor, old.id, true)).ok).toBe(false);
    expect((await variant(id, "Black / M")).sku).toBe(old.sku);
  });

  it("FR-CAT-006: an unknown variant is refused", async () => {
    expect((await setVariantEnabled(actor, "nope", false)).ok).toBe(false);
  });
});

describe("FR-CAT-012 automatic SKUs", () => {
  it("FR-CAT-012: SKU is code-number-colour-size", async () => {
    const { id } = await create({ sizes: ["M"] });
    const { productNo } = await testDb().product.findUniqueOrThrow({ where: { id } });
    expect((await variant(id, "Black / M")).sku).toBe(
      `${tops.code}-${String(productNo).padStart(4, "0")}-BLA-M`,
    );
  });

  it("FR-CAT-012 (DEC-174): Light Blue and Light Grey get LIG and LI2; Red gets RED", async () => {
    const { id } = await create({
      sizes: ["M"],
      colours: [{ name: "Light Blue" }, { name: "Light Grey" }, { name: "Red" }],
    });
    const skus = (await get(id)).variants.map((v) => v.sku.split("-")[2]);
    expect(skus).toEqual(["LIG", "LI2", "RED"]);
  });

  /** As p2-05 will leave it: published once, then moved back to Draft. publishedAt stays. */
  const publishedOnce = (id: string) =>
    testDb().product.update({ where: { id }, data: { status: "DRAFT", publishedAt: new Date() } });

  /** Renames the colours, by their current names, in one save. */
  async function rename(id: string, names: Record<string, string>) {
    const { colours } = await get(id);
    await save(id, { colours: colours.map((c) => ({ ...c, name: names[c.name] ?? c.name })) });
  }

  const skuOf = async (id: string, label: string) => (await variant(id, label)).sku;

  it("FR-CAT-012: never published, renaming Balck to Black rebuilds the SKUs", async () => {
    const { id } = await create({ sizes: ["M", "L"], colours: [{ name: "Balck" }] });
    const before = await variant(id, "Balck / M");
    expect(before.sku).toMatch(/-BAL-M$/);
    await setVariantEnabled(actor, (await variant(id, "Balck / L")).id, false);

    await rename(id, { Balck: "Black" });
    const after = await variant(id, "Black / M");
    expect(after).toMatchObject({ id: before.id, sku: before.sku.replace("-BAL-", "-BLA-") });
    // Switched-off variants follow too, and a size added later uses the new code.
    expect(await variant(id, "Black / L")).toMatchObject({ enabled: false });
    expect(await skuOf(id, "Black / L")).toMatch(/-BLA-L$/);
    await save(id, { sizes: ["M", "XL"] });
    expect(await skuOf(id, "Black / XL")).toMatch(/-BLA-XL$/);
  });

  it("FR-CAT-012: published once and back in Draft, renaming a colour keeps the SKUs", async () => {
    const { id } = await create({ sizes: ["M"], colours: [{ name: "Balck" }] });
    const sku = await skuOf(id, "Balck / M");
    await publishedOnce(id);

    await rename(id, { Balck: "Black" });
    expect(await skuOf(id, "Black / M")).toBe(sku);
    // A size added later still uses the colour's fixed code.
    await save(id, { sizes: ["M", "L"] });
    expect(await skuOf(id, "Black / L")).toBe(sku.replace(/-M$/, "-L"));
  });

  it("FR-CAT-012: never published, a colour renamed to Light Grey beside Light Blue gets LI2", async () => {
    const { id } = await create({ sizes: ["M"], colours: [{ name: "Light Blue" }, { name: "Red" }] });
    const blue = await skuOf(id, "Light Blue / M");
    expect(blue).toMatch(/-LIG-M$/);

    await rename(id, { Red: "Light Grey" });
    expect(await skuOf(id, "Light Grey / M")).toMatch(/-LI2-M$/);
    expect(await skuOf(id, "Light Blue / M")).toBe(blue);
  });

  it("FR-CAT-012: two colours that swap names in one save swap codes before publishing", async () => {
    const { id } = await create({ sizes: ["M"], colours: [{ name: "Black" }, { name: "Red" }] });
    const black = await variant(id, "Black / M");
    const red = await variant(id, "Red / M");
    await rename(id, { Black: "Red", Red: "Black" });
    expect(await variant(id, "Red / M")).toMatchObject({ id: black.id, sku: red.sku });
    expect(await variant(id, "Black / M")).toMatchObject({ id: red.id, sku: black.sku });
  });

  it("FR-CAT-012: a rename after a move keeps the SKU's category code", async () => {
    const category = await createTestCategory();
    const { id } = await create({ categoryId: category.id, sizes: ["M"] });
    const sku = await skuOf(id, "Black / M");
    await renameCategory(actor, category.id, `${category.name} new`);
    await save(id, { categoryId: tops.id });
    expect(await skuOf(id, "Black / M")).toBe(sku);

    await rename(id, { Black: "Navy" });
    expect(await skuOf(id, "Navy / M")).toBe(sku.replace("-BLA-", "-NAV-"));
    await deleteTestCategories([category.id]);
  });

  it("FR-CAT-012: a colour cannot be renamed to a removed colour's name", async () => {
    const { id } = await create({ colours: [{ name: "Black" }, { name: "Red" }] });
    const [black] = (await get(id)).colours;
    await save(id, { colours: [black] });
    const result = await updateProduct(actor, id, {
      ...(await formOf(id)),
      colours: [{ ...black, name: "Red" }],
    });
    expect(result.ok ? {} : result.errors).toHaveProperty("colours");
  });
});

describe("FR-CAT-005 and FR-ADM-010 price", () => {
  const priceRows = (id: string) =>
    Promise.all([
      testDb().priceChange.findMany({ where: { productId: id }, orderBy: { createdAt: "asc" } }),
      testDb().auditLog.findMany({ where: { entityType: "Product", entityId: id } }),
    ]);

  it("FR-ADM-010: creating a product writes no PriceChange and no audit row", async () => {
    const { id } = await create();
    expect(await priceRows(id)).toEqual([[], []]);
  });

  it("FR-ADM-010: changing a saved price writes one PriceChange row and one audit row", async () => {
    const { id } = await create();
    await save(id, { price: "2990" });
    const [changes, audits] = await priceRows(id);
    expect(changes).toMatchObject([{ oldPrice: 2490, newPrice: 2990, staffId: actor.staffId }]);
    expect(audits).toMatchObject([
      { action: "price.change", staffId: actor.staffId, before: { price: 2490 }, after: { price: 2990 } },
    ]);
    await save(id, { name: "Same price" });
    const [after] = await priceRows(id);
    expect(after).toHaveLength(1);
  });

  it("FR-ADM-010: two saves at once record a chain of prices, not the same old price twice", async () => {
    const { id } = await create();
    const form = await formOf(id);
    await Promise.all(["3000", "3500"].map((price) => updateProduct(actor, id, { ...form, price })));
    const [changes] = await priceRows(id);
    expect(changes).toHaveLength(2);
    expect(changes[1].oldPrice).toBe(changes[0].newPrice);
    expect((await get(id)).price).toBe(changes[1].newPrice);
  });

  it("FR-CAT-005: the product has the only price, so every variant sells at the new one", async () => {
    const test = await createTestProduct({ sizes: ["M", "L"], colours: ["Black", "Red"], price: 2000 });
    await save(test.id, { price: "2600" });
    const rows = await testDb().variant.findMany({
      where: { productId: test.id },
      include: { product: { select: { price: true } } },
    });
    expect(rows.map((v) => v.product.price)).toEqual([2600, 2600, 2600, 2600]);
    expect(rows[0]).not.toHaveProperty("price");
  });

  it("FR-CAT-004: updating a product that does not exist is refused", async () => {
    const result = await updateProduct(actor, "nope", input());
    expect(result.ok).toBe(false);
  });
});
