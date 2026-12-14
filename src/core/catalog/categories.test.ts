import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { authorize } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { createTestCategory, deleteTestCategories, freeTestCode } from "../test/category";
import { createTestSession, createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { createCategory, deleteCategory, listCategories, renameCategory } from "./categories";
import { LAUNCH_CATEGORIES, seedLaunchCategories } from "./launch-categories";
import { ensureSizeLists } from "./size-lists";

// FR-CAT-002, 012, 019 on the real Postgres.

const categories: string[] = [];
let staffId = "";
let actor: SessionStaff;

beforeAll(async () => {
  await ensureSizeLists(testDb());
  staffId = (await createTestStaff()).id;
  actor = await authorize(await createTestSession(staffId), "categories.manage");
});

afterAll(async () => {
  await deleteTestCategories(categories);
  await deleteTestStaff([staffId]);
});

const tag = () => randomBytes(4).toString("hex");

async function create(input: Partial<{ name: string; code: string; sizeList: string }> = {}) {
  const result = await createCategory(actor, {
    name: input.name ?? `Shorts ${tag()}`,
    code: input.code ?? (await freeTestCode()),
    sizeList: input.sizeList ?? "Tops",
  });
  if (result.ok) categories.push(result.id);
  return result;
}

const find = async (id: string) => (await listCategories(actor)).find((c) => c.id === id);

async function addProduct(categoryId: string) {
  const fit = await testDb().fit.upsert({
    where: { nameLower: "test fixture fit" },
    update: {},
    create: { name: "Test fixture fit", nameLower: "test fixture fit" },
  });
  const t = tag();
  return testDb().product.create({
    data: { name: `Test product ${t}`, slug: `test-product-${t}`, categoryId, fitId: fit.id, price: 1000 },
  });
}

describe("categories", () => {
  it("FR-CAT-002 a new category is returned by listCategories() straight away", async () => {
    const name = `Shorts ${tag()}`;
    const result = await create({ name: `  ${name}  ` });
    if (!result.ok) throw new Error("not created");
    expect(await find(result.id)).toMatchObject({ name, sizeList: "Tops", productCount: 0 });
  });

  it("FR-CAT-002 refuses the same name in another case", async () => {
    const t = tag();
    await create({ name: `Shorts ${t}` });
    const again = await create({ name: `shorts ${t}` });
    expect(again).toEqual({ ok: false, errors: { name: "There is already a category with this name." } });
  });

  it("FR-CAT-002 takes names of 1 to 40 characters", async () => {
    const forty = `${tag()}${"a".repeat(32)}`;
    expect((await create({ name: forty })).ok).toBe(true);
    expect(await create({ name: `${forty}b` })).toEqual({
      ok: false,
      errors: { name: "Use at most 40 characters." },
    });
    expect(await create({ name: "   " })).toEqual({ ok: false, errors: { name: "Enter a name." } });
  });

  it("FR-CAT-002 renaming keeps the products in the category and keeps the code", async () => {
    const category = await createTestCategory();
    categories.push(category.id);
    const product = await addProduct(category.id);
    const name = `Tees ${tag()}`;

    expect(await renameCategory(actor, category.id, name)).toEqual({ ok: true });
    expect(await find(category.id)).toMatchObject({ name, code: category.code, productCount: 1 });
    const after = await testDb().product.findUniqueOrThrow({ where: { id: product.id } });
    expect(after.categoryId).toBe(category.id);
  });

  it("FR-CAT-002 refuses renaming to another category's name, allows a change of case", async () => {
    const one = await createTestCategory();
    const two = await createTestCategory();
    categories.push(one.id, two.id);
    expect(await renameCategory(actor, two.id, one.name.toUpperCase())).toMatchObject({ ok: false });
    expect(await renameCategory(actor, one.id, one.name.toUpperCase())).toEqual({ ok: true });
  });

  it("FR-CAT-002 a renamed category's old name can be used by a new one", async () => {
    const name = `Shorts ${tag()}`;
    const first = await create({ name });
    if (!first.ok) throw new Error("not created");
    await renameCategory(actor, first.id, `Tees ${tag()}`);
    expect((await create({ name })).ok).toBe(true);
  });

  it("FR-CAT-002 refuses to delete a category with products and gives the count", async () => {
    const category = await createTestCategory();
    categories.push(category.id);
    await addProduct(category.id);
    await addProduct(category.id);

    expect(await deleteCategory(actor, category.id)).toEqual({
      ok: false,
      error: `${category.name} has 2 products. Move them to another category first.`,
    });
    expect(await find(category.id)).toBeDefined();
  });

  it("FR-CAT-002 deletes an empty category", async () => {
    const category = await createTestCategory();
    categories.push(category.id);
    expect(await deleteCategory(actor, category.id)).toEqual({ ok: true });
    expect(await find(category.id)).toBeUndefined();
  });

  it("FR-CAT-012 the code must be 3 letters", async () => {
    for (const code of ["", "AB", "ABCD", "A1C", "A-C"])
      expect(await create({ code })).toEqual({
        ok: false,
        errors: { code: "The code must be 3 letters, A to Z." },
      });
  });

  it("FR-CAT-012 the code is saved in capitals and must be unique", async () => {
    const code = await freeTestCode();
    const first = await create({ code: code.toLowerCase() });
    if (!first.ok) throw new Error("not created");
    expect((await find(first.id))?.code).toBe(code);
    expect(await create({ code })).toEqual({
      ok: false,
      errors: { code: "Another category already uses this code." },
    });
  });

  it("FR-CAT-019 a new category must pick Tops or Waist", async () => {
    for (const sizeList of ["", "Test preset", "tops"])
      expect(await create({ sizeList })).toEqual({
        ok: false,
        errors: { sizeList: "Choose a size list." },
      });
    const waist = await create({ sizeList: "Waist" });
    if (!waist.ok) throw new Error("not created");
    expect((await find(waist.id))?.sizeList).toBe("Waist");
  });

  it("FR-CAT-001 seeding creates Shirts, T-shirts and Pants once, however often it runs", async () => {
    await seedLaunchCategories(testDb());
    await seedLaunchCategories(testDb());
    const codes = LAUNCH_CATEGORIES.map((c) => c.code);
    const seeded = (await listCategories(actor)).filter((c) => codes.includes(c.code));
    expect(seeded.map((c) => c.code).sort()).toEqual(["PNT", "SHR", "TSH"]);
    // Staff may have renamed them on a dev database; the codes never change.
    expect(seeded.find((c) => c.code === "PNT")?.sizeList).toBe("Waist");
  });
});
