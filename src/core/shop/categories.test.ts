import { afterAll, describe, expect, it } from "vitest";
import { createTestProduct, deleteTestProducts } from "../test/product";
import { createTestCategory, deleteTestCategories } from "../test/category";
import { testDb } from "../test/staff";
import { listShopCategories } from "./categories";

const products: string[] = [];
const categories: string[] = [];

afterAll(async () => {
  await deleteTestProducts(products);
  await deleteTestCategories(categories);
});

async function listedIds(): Promise<string[]> {
  return (await listShopCategories()).map((c) => c.id);
}

async function setStatus(id: string, status: "DRAFT" | "PUBLISHED") {
  await testDb().product.update({ where: { id }, data: { status } });
}

describe("listShopCategories", () => {
  it("FR-CAT-002 leaves out a category with no products", async () => {
    const empty = await createTestCategory();
    categories.push(empty.id);
    expect(await listedIds()).not.toContain(empty.id);
  });

  it("FR-CAT-002 adds a category when a product in it is published, and drops it when hidden", async () => {
    const product = await createTestProduct();
    products.push(product.id);
    expect(await listedIds()).not.toContain(product.categoryId);

    await setStatus(product.id, "PUBLISHED");
    const listed = (await listShopCategories()).filter((c) => c.id === product.categoryId);
    expect(listed).toHaveLength(1);
    expect(listed[0]?.slug).toBeTruthy();

    await setStatus(product.id, "DRAFT");
    expect(await listedIds()).not.toContain(product.categoryId);
  });

  it("FR-CAT-002 keeps the admin's menu order", async () => {
    const first = await createTestProduct();
    const second = await createTestProduct();
    products.push(first.id, second.id);
    await testDb().category.update({ where: { id: first.categoryId }, data: { position: 1001 } });
    await testDb().category.update({ where: { id: second.categoryId }, data: { position: 1000 } });
    await setStatus(first.id, "PUBLISHED");
    await setStatus(second.id, "PUBLISHED");

    const ids = await listedIds();
    expect(ids.indexOf(second.categoryId)).toBeLessThan(ids.indexOf(first.categoryId));
  });
});
