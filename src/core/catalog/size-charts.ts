import "server-only";
import { roleAllows, type Permission } from "../auth/permissions";
import { ForbiddenError } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { db } from "../db";
import { storage, StorageError, type StoredPhoto } from "../storage";
import { checkUpload } from "../storage/types";
import { deleteStoredFile, type PhotoFile } from "./photos";

// Size charts (FR-CAT-009): one image per category, and a product may have its own. 01 §4: Owner and Store
// Manager (keys "categories.manage" and "products.manage"). The admin action calls requireRole() first;
// every helper here checks the role again. The storage key, width and height are saved (DEC-182).

export type SizeChartResult = { ok: true } | { ok: false; error: string };
export type SizeChartTarget = { categoryId: string } | { productId: string };

export type SizeChart = { url: string; width: number; height: number }; // for <Image> (NFR-PERF-003)
export type CategorySizeChart = { id: string; name: string; chart: SizeChart | null };
export type ProductSizeChart = { categoryName: string; own: SizeChart | null; category: SizeChart | null };

/** DEC-182: a narrower image is blurry on a phone. */
export const MIN_SIZE_CHART_WIDTH = 750;

const TOO_NARROW = `Size chart must be at least ${MIN_SIZE_CHART_WIDTH} px wide.`;
const NOT_FOUND = {
  category: "This category was not found.",
  product: "This product was not found.",
};

/** The columns of a chart, on a category or a product. All set or all empty (CHECK). */
type ChartColumns = {
  sizeChartKey: string | null;
  sizeChartWidth: number | null;
  sizeChartHeight: number | null;
};

const chartColumns = { sizeChartKey: true, sizeChartWidth: true, sizeChartHeight: true } as const;

function assertAllowed(actor: SessionStaff, permission: Permission): void {
  if (!roleAllows(actor.role, permission)) throw new ForbiddenError("WRONG_ROLE", permission);
}

function storedChart(row: ChartColumns): StoredPhoto | null {
  const { sizeChartKey: key, sizeChartWidth: width, sizeChartHeight: height } = row;
  return key !== null && width !== null && height !== null ? { key, width, height } : null;
}

function shownChart(row: ChartColumns): SizeChart | null {
  const chart = storedChart(row);
  return chart && { url: storage().url(chart.key), width: chart.width, height: chart.height };
}

/** The chart a product page shows: the product's own, else its category's, else none (hide the link). */
export function sizeChartFor(product: ChartColumns & { category: ChartColumns }): StoredPhoto | null {
  return storedChart(product) ?? storedChart(product.category);
}

/** All categories in menu order, each with its chart. */
export async function listCategorySizeCharts(actor: SessionStaff): Promise<CategorySizeChart[]> {
  assertAllowed(actor, "categories.manage");
  const rows = await db.category.findMany({
    select: { id: true, name: true, ...chartColumns },
    orderBy: [{ position: "asc" }, { name: "asc" }],
  });
  return rows.map((c) => ({ id: c.id, name: c.name, chart: shownChart(c) }));
}

export async function getProductSizeChart(
  actor: SessionStaff,
  productId: string,
): Promise<ProductSizeChart | null> {
  assertAllowed(actor, "products.manage");
  const product = await db.product.findUnique({
    where: { id: productId },
    select: { ...chartColumns, category: { select: { name: true, ...chartColumns } } },
  });
  if (!product) return null;
  return {
    categoryName: product.category.name,
    own: shownChart(product),
    category: shownChart(product.category),
  };
}

/**
 * Saves a chart (or none) on the category or product and returns the key it replaces. The row lock makes
 * two changes at once take turns, so no file is left without a row. `undefined`: there is no such row.
 */
async function swapChart(
  target: SizeChartTarget,
  chart: StoredPhoto | null,
): Promise<string | null | undefined> {
  const data: ChartColumns = {
    sizeChartKey: chart?.key ?? null,
    sizeChartWidth: chart?.width ?? null,
    sizeChartHeight: chart?.height ?? null,
  };
  return db.$transaction(async (tx) => {
    const select = { sizeChartKey: true } as const;
    if ("categoryId" in target) {
      const where = { id: target.categoryId };
      await tx.$executeRaw`SELECT 1 FROM "Category" WHERE "id" = ${target.categoryId} FOR UPDATE`;
      const row = await tx.category.findUnique({ where, select });
      if (row) await tx.category.update({ where, data });
      return row?.sizeChartKey;
    }
    const where = { id: target.productId };
    await tx.$executeRaw`SELECT 1 FROM "Product" WHERE "id" = ${target.productId} FOR UPDATE`;
    const row = await tx.product.findUnique({ where, select });
    if (row) await tx.product.update({ where, data });
    return row?.sizeChartKey;
  });
}

async function setChart(target: SizeChartTarget, file: PhotoFile): Promise<SizeChartResult> {
  const kind = "categoryId" in target ? "category" : "product";
  const path = `size-charts/${kind}/chart`;
  let chart: StoredPhoto;
  try {
    // Checked before uploading, so a narrow chart never reaches the storage.
    if (checkUpload(path, file.bytes, file.contentType).width < MIN_SIZE_CHART_WIDTH)
      return { ok: false, error: TOO_NARROW };
    chart = await storage().put(path, file.bytes, file.contentType);
  } catch (err) {
    if (err instanceof StorageError) return { ok: false, error: err.message };
    throw err;
  }
  let old: string | null | undefined;
  try {
    old = await swapChart(target, chart);
  } catch (err) {
    await deleteStoredFile(chart.key);
    throw err;
  }
  if (old === undefined) {
    await deleteStoredFile(chart.key);
    return { ok: false, error: NOT_FOUND[kind] };
  }
  if (old) await deleteStoredFile(old);
  return { ok: true };
}

export async function setCategorySizeChart(
  actor: SessionStaff,
  categoryId: string,
  file: PhotoFile,
): Promise<SizeChartResult> {
  assertAllowed(actor, "categories.manage");
  return setChart({ categoryId }, file);
}

export async function setProductSizeChart(
  actor: SessionStaff,
  productId: string,
  file: PhotoFile,
): Promise<SizeChartResult> {
  assertAllowed(actor, "products.manage");
  return setChart({ productId }, file);
}

/** Removes the chart and its stored file. Removing a chart that is not there is fine. */
export async function removeSizeChart(
  actor: SessionStaff,
  target: SizeChartTarget,
): Promise<SizeChartResult> {
  assertAllowed(actor, "categoryId" in target ? "categories.manage" : "products.manage");
  const old = await swapChart(target, null);
  if (old === undefined)
    return { ok: false, error: NOT_FOUND["categoryId" in target ? "category" : "product"] };
  if (old) await deleteStoredFile(old);
  return { ok: true };
}
