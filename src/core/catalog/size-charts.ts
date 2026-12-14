import "server-only";
import { roleAllows, type Permission } from "../auth/permissions";
import { ForbiddenError } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { db } from "../db";
import { storage, StorageError } from "../storage";
import { deleteStoredFile, type PhotoFile } from "./photos";

// Size charts (FR-CAT-009): one image per category, and a product may have its own. 01 §4: Owner and Store
// Manager (keys "categories.manage" and "products.manage"). The admin action calls requireRole() first;
// every helper here checks the role again. Only the storage key is saved.

export type SizeChartResult = { ok: true } | { ok: false; error: string };
export type SizeChartTarget = { categoryId: string } | { productId: string };

export type CategorySizeChart = { id: string; name: string; chartUrl: string | null };
export type ProductSizeChart = { categoryName: string; ownUrl: string | null; categoryUrl: string | null };

const NOT_FOUND = {
  category: "This category was not found.",
  product: "This product was not found.",
};

function assertAllowed(actor: SessionStaff, permission: Permission): void {
  if (!roleAllows(actor.role, permission)) throw new ForbiddenError("WRONG_ROLE", permission);
}

const chartUrl = (key: string | null) => (key ? storage().url(key) : null);

/** The key of the chart a product page shows: the product's own, else its category's, else none (hide it). */
export function sizeChartFor(product: {
  sizeChartKey: string | null;
  category: { sizeChartKey: string | null };
}): string | null {
  return product.sizeChartKey ?? product.category.sizeChartKey;
}

/** All categories in menu order, each with its chart. */
export async function listCategorySizeCharts(actor: SessionStaff): Promise<CategorySizeChart[]> {
  assertAllowed(actor, "categories.manage");
  const rows = await db.category.findMany({
    select: { id: true, name: true, sizeChartKey: true },
    orderBy: [{ position: "asc" }, { name: "asc" }],
  });
  return rows.map((c) => ({ id: c.id, name: c.name, chartUrl: chartUrl(c.sizeChartKey) }));
}

export async function getProductSizeChart(
  actor: SessionStaff,
  productId: string,
): Promise<ProductSizeChart | null> {
  assertAllowed(actor, "products.manage");
  const product = await db.product.findUnique({
    where: { id: productId },
    select: { sizeChartKey: true, category: { select: { name: true, sizeChartKey: true } } },
  });
  if (!product) return null;
  return {
    categoryName: product.category.name,
    ownUrl: chartUrl(product.sizeChartKey),
    categoryUrl: chartUrl(product.category.sizeChartKey),
  };
}

/**
 * Saves a chart key on the category or product and returns the one it replaces. The row lock makes two
 * changes at once take turns, so no file is left without a row. `undefined`: there is no such row.
 */
async function swapKey(target: SizeChartTarget, key: string | null): Promise<string | null | undefined> {
  return db.$transaction(async (tx) => {
    const select = { sizeChartKey: true } as const;
    if ("categoryId" in target) {
      const where = { id: target.categoryId };
      await tx.$executeRaw`SELECT 1 FROM "Category" WHERE "id" = ${target.categoryId} FOR UPDATE`;
      const row = await tx.category.findUnique({ where, select });
      if (row) await tx.category.update({ where, data: { sizeChartKey: key } });
      return row?.sizeChartKey;
    }
    const where = { id: target.productId };
    await tx.$executeRaw`SELECT 1 FROM "Product" WHERE "id" = ${target.productId} FOR UPDATE`;
    const row = await tx.product.findUnique({ where, select });
    if (row) await tx.product.update({ where, data: { sizeChartKey: key } });
    return row?.sizeChartKey;
  });
}

async function setChart(target: SizeChartTarget, file: PhotoFile): Promise<SizeChartResult> {
  const kind = "categoryId" in target ? "category" : "product";
  let key: string;
  try {
    ({ key } = await storage().put(`size-charts/${kind}/chart`, file.bytes, file.contentType));
  } catch (err) {
    if (err instanceof StorageError) return { ok: false, error: err.message };
    throw err;
  }
  let old: string | null | undefined;
  try {
    old = await swapKey(target, key);
  } catch (err) {
    await deleteStoredFile(key);
    throw err;
  }
  if (old === undefined) {
    await deleteStoredFile(key);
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
  const old = await swapKey(target, null);
  if (old === undefined)
    return { ok: false, error: NOT_FOUND["categoryId" in target ? "category" : "product"] };
  if (old) await deleteStoredFile(old);
  return { ok: true };
}
