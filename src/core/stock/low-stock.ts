import "server-only";
import { audit } from "../audit";
import { assertRole } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { db } from "../db";
import { labelVariants, OPTIONS_FOR_LABELS } from "./product-stock";
import { WAITING_STATUSES, waitingCounts } from "./waiting-counts";

// Low-stock threshold and the low-stock lists (FR-ADM-007, FR-INV-012, FR-MKT-005). One number for the whole
// store, in the one StoreSettings row (id 1, seeded at 3). 01 §4: both roles change it ("stock.lowThreshold")
// and see waiting counts ("stock.alertCounts"). Counts only, never emails (DEC-100). The work page (P7,
// FR-ADM-005) shows these lists.

const SETTINGS_ID = 1;
/** FR-ADM-007 (DEC-065): the threshold starts at 3 units. */
export const DEFAULT_LOW_STOCK_THRESHOLD = 3;
/** The database column is a 32-bit integer. */
const MAX_THRESHOLD = 2_147_483_647;

export async function getLowStockThreshold(): Promise<number> {
  const row = await db.storeSettings.findUnique({
    where: { id: SETTINGS_ID },
    select: { lowStockThreshold: true },
  });
  return row?.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;
}

export type SetThresholdResult = { ok: true; before: number; after: number } | { ok: false; error: string };

/** Sets the store's low-stock threshold (a whole number, 0 or more) and audits the change. */
export async function setLowStockThreshold(actor: SessionStaff, n: number): Promise<SetThresholdResult> {
  await assertRole(actor, "stock.lowThreshold");
  if (!Number.isSafeInteger(n) || n < 0 || n > MAX_THRESHOLD)
    return { ok: false, error: "Enter a whole number, 0 or more." };
  return db.$transaction(async (tx) => {
    const current = await tx.storeSettings.findUnique({
      where: { id: SETTINGS_ID },
      select: { lowStockThreshold: true },
    });
    const before = current?.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;
    await tx.storeSettings.upsert({
      where: { id: SETTINGS_ID },
      update: { lowStockThreshold: n },
      create: { id: SETTINGS_ID, lowStockThreshold: n },
    });
    if (before !== n)
      await audit(tx, {
        staffId: actor.staffId,
        action: "settings.lowStockThreshold",
        entityType: "StoreSettings",
        entityId: String(SETTINGS_ID),
        before: { lowStockThreshold: before },
        after: { lowStockThreshold: n },
      });
    return { ok: true, before, after: n };
  });
}

export type StockLevel = "low" | "soldOut" | null;

/**
 * FR-ADM-007: 0 is sold out, 1 to the threshold is low stock. A switched-off variant is neither (FR-INV-012).
 * The stock page marks its rows with it, using getLowStockThreshold().
 */
export function stockLevel(variant: { stock: number; enabled: boolean }, threshold: number): StockLevel {
  if (!variant.enabled) return null;
  if (variant.stock <= 0) return "soldOut";
  return variant.stock <= threshold ? "low" : null;
}

export type LowStockItem = {
  variantId: string;
  productId: string;
  productName: string;
  /** "Black / M" */
  label: string;
  stock: number;
};

export type SoldOutWaitingItem = Omit<LowStockItem, "stock"> & {
  /** Waiting back-in-stock alerts. A count, never who. */
  waiting: number;
};

/** DEC-190: both lists show Published products only. The stock page still marks every product's rows. */
const LISTED_PRODUCTS = { status: "PUBLISHED" } as const;

const VARIANT_SELECT = {
  id: true,
  sku: true,
  stock: true,
  productId: true,
  optionValues: { select: { optionValueId: true } },
  product: { select: { name: true, options: OPTIONS_FOR_LABELS } },
} as const;

type VariantRow = {
  id: string;
  sku: string;
  stock: number;
  productId: string;
  optionValues: { optionValueId: string }[];
  product: { name: string; options: { values: { id: string; label: string }[] }[] };
};

/** Labels each variant with its product's options ("White / L"). */
function labelled(rows: VariantRow[]): (VariantRow & { label: string })[] {
  const byProduct = new Map<string, VariantRow[]>();
  for (const row of rows) byProduct.set(row.productId, [...(byProduct.get(row.productId) ?? []), row]);
  return [...byProduct.values()].flatMap((variants) => labelVariants(variants[0].product.options, variants));
}

/**
 * FR-ADM-007, FR-INV-012: enabled variants of Published products (DEC-190) with stock from 1 to the threshold
 * ("Black / M: 1 left"), the fewest left first, then by product name. Both roles.
 */
export async function listLowStock(actor: SessionStaff): Promise<LowStockItem[]> {
  await assertRole(actor, "stock.adjust");
  const threshold = await getLowStockThreshold();
  if (threshold < 1) return [];
  const rows = await db.variant.findMany({
    where: { enabled: true, stock: { gte: 1, lte: threshold }, product: LISTED_PRODUCTS },
    select: VARIANT_SELECT,
  });
  return labelled(rows)
    .map((v) => ({
      variantId: v.id,
      productId: v.productId,
      productName: v.product.name,
      label: v.label,
      stock: v.stock,
    }))
    .sort((a, b) => a.stock - b.stock || a.productName.localeCompare(b.productName));
}

/**
 * FR-MKT-005, FR-INV-012: enabled variants of Published products (DEC-190) with stock 0 and at least one
 * waiting alert ("White / L: 4 waiting"), the most waiting first, then by product name. Counts only, never
 * email addresses.
 */
export async function listSoldOutWaiting(actor: SessionStaff): Promise<SoldOutWaitingItem[]> {
  await assertRole(actor, "stock.alertCounts");
  const rows = await db.variant.findMany({
    where: {
      enabled: true,
      stock: 0,
      product: LISTED_PRODUCTS,
      alerts: { some: { status: { in: [...WAITING_STATUSES] } } },
    },
    select: VARIANT_SELECT,
  });
  const counts = await waitingCounts(rows.map((r) => r.id));
  return labelled(rows)
    .map((v) => ({
      variantId: v.id,
      productId: v.productId,
      productName: v.product.name,
      label: v.label,
      waiting: counts.get(v.id) ?? 0,
    }))
    .filter((v) => v.waiting > 0)
    .sort((a, b) => b.waiting - a.waiting || a.productName.localeCompare(b.productName));
}
