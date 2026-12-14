import { access } from "node:fs/promises";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { authorize } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { createTestProduct, deleteTestProducts } from "../test/product";
import { createTestSession, createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import type { PhotoFile } from "./photos";
import {
  getProductSizeChart,
  removeSizeChart,
  setCategorySizeChart,
  setProductSizeChart,
  sizeChartFor,
} from "./size-charts";

// Size charts on the real Postgres, with local disk storage (no network).
const UPLOADS = path.join(process.cwd(), "uploads");

// 1x1 PNG
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
const png: PhotoFile = { bytes: PNG, contentType: "image/png" };

let actor: SessionStaff;
const staff: string[] = [];

beforeAll(async () => {
  const { id } = await createTestStaff({ role: "STORE_MANAGER" });
  staff.push(id);
  actor = await authorize(await createTestSession(id), "products.manage");
});

const charts: ({ productId: string } | { categoryId: string })[] = [];

async function deleteUploads() {
  for (const target of charts) await removeSizeChart(actor, target);
}

afterAll(async () => {
  await deleteUploads();
  await deleteTestProducts();
  await deleteTestStaff(staff);
});

const keys = (productId: string) =>
  testDb().product.findUniqueOrThrow({
    where: { id: productId },
    select: { sizeChartKey: true, category: { select: { sizeChartKey: true } } },
  });

const exists = (key: string) =>
  access(path.join(UPLOADS, key)).then(
    () => true,
    () => false,
  );

describe("FR-CAT-009 size chart", () => {
  it("FR-CAT-009 sizeChartFor() returns the product chart, else the category chart, else none", async () => {
    const { id, categoryId } = await createTestProduct();
    charts.push({ productId: id }, { categoryId });
    expect(sizeChartFor(await keys(id))).toBeNull();

    expect(await setCategorySizeChart(actor, categoryId, png)).toEqual({ ok: true });
    const category = (await keys(id)).category.sizeChartKey!;
    expect(sizeChartFor(await keys(id))).toBe(category);

    expect(await setProductSizeChart(actor, id, png)).toEqual({ ok: true });
    const own = (await keys(id)).sizeChartKey!;
    expect(own).not.toBe(category);
    expect(sizeChartFor(await keys(id))).toBe(own);
    expect(await getProductSizeChart(actor, id)).toMatchObject({
      ownUrl: `/api/uploads/${own}`,
      categoryUrl: `/api/uploads/${category}`,
    });

    expect(await removeSizeChart(actor, { productId: id })).toEqual({ ok: true });
    expect(sizeChartFor(await keys(id))).toBe(category);
    expect(await exists(own)).toBe(false);

    expect(await removeSizeChart(actor, { categoryId })).toEqual({ ok: true });
    expect(sizeChartFor(await keys(id))).toBeNull();
    expect(await exists(category)).toBe(false);
  });

  it("FR-CAT-009 replacing a chart deletes the old file; a refused file leaves the chart", async () => {
    const { id } = await createTestProduct();
    charts.push({ productId: id });
    await setProductSizeChart(actor, id, png);
    const first = (await keys(id)).sizeChartKey!;
    await setProductSizeChart(actor, id, png);
    const second = (await keys(id)).sizeChartKey!;
    expect(await exists(first)).toBe(false);
    expect(await exists(second)).toBe(true);

    expect(await setProductSizeChart(actor, id, { bytes: PNG, contentType: "image/gif" })).toEqual({
      ok: false,
      error: "Please upload a JPG, PNG or WEBP photo.",
    });
    expect((await keys(id)).sizeChartKey).toBe(second);
  });

  it("FR-CAT-009 refuses an unknown product or category", async () => {
    expect(await setProductSizeChart(actor, "missing", png)).toEqual({
      ok: false,
      error: "This product was not found.",
    });
    expect(await setCategorySizeChart(actor, "missing", png)).toEqual({
      ok: false,
      error: "This category was not found.",
    });
  });
});
