import "server-only";
import { assertRole } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { db } from "../db";
import type { Prisma } from "../generated/prisma/client";
import type { StockReason } from "../generated/prisma/enums";
import { labelVariants, OPTIONS_FOR_LABELS } from "./product-stock";
import { STOCK_REASON_LABELS } from "./reasons";

// A product's stock history (FR-INV-002, 08 §4 "Stock history"): its own read-only page, both roles (01 §4,
// "stock.history"). The page calls requireRole("stock.history") first; this checks again. Nothing here writes.

export const STOCK_HISTORY_PAGE_SIZE = 50;

export type StockMovementLink =
  | { kind: "shopSale"; id: string; label: string }
  | { kind: "order"; id: string; label: string }
  | { kind: "exchange"; id: string; label: string }
  | { kind: "receipt"; id: string; label: string };

export type StockHistoryItem = {
  id: string;
  variantId: string;
  sku: string;
  /** "White / L". */
  variantLabel: string;
  change: number;
  stockBefore: number;
  stockAfter: number;
  reason: StockReason;
  reasonLabel: string;
  /** The staff member's name, or "System" when no staff member made it. */
  who: string;
  createdAt: Date;
  link: StockMovementLink | null;
  note: string | null;
};

export type StockHistory = {
  product: { id: string; name: string };
  /** Every variant of the product, by colour then size: the variant filter. */
  variants: { id: string; sku: string; label: string }[];
  movements: StockHistoryItem[];
  /** Pass as `cursor` for the next (older) page; null on the last page. */
  nextCursor: string | null;
};

/**
 * A product's stock movements, newest first, a page at a time; optionally one variant's or one reason's.
 * Null if the product does not exist. An unknown cursor starts from the newest.
 */
export async function listStockMovements(
  actor: SessionStaff,
  {
    productId,
    variantId,
    reason,
    cursor,
  }: { productId: string; variantId?: string; reason?: StockReason; cursor?: string },
): Promise<StockHistory | null> {
  await assertRole(actor, "stock.history");
  const product = await db.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      name: true,
      options: OPTIONS_FOR_LABELS,
      variants: { select: { id: true, sku: true, optionValues: { select: { optionValueId: true } } } },
    },
  });
  if (!product) return null;
  const variants = labelVariants(product.options, product.variants);
  const byId = new Map(variants.map((v) => [v.id, v]));

  const where: Prisma.StockMovementWhereInput = {
    variant: { productId },
    ...(variantId ? { variantId } : {}),
    ...(reason ? { reason } : {}),
  };
  const after = cursor
    ? await db.stockMovement.findFirst({
        where: { id: cursor, variant: { productId } },
        select: { id: true, createdAt: true },
      })
    : null;
  const rows = await db.stockMovement.findMany({
    where: after
      ? {
          AND: [
            where,
            {
              OR: [
                { createdAt: { lt: after.createdAt } },
                { createdAt: after.createdAt, id: { lt: after.id } },
              ],
            },
          ],
        }
      : where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: STOCK_HISTORY_PAGE_SIZE + 1,
  });
  const page = rows.slice(0, STOCK_HISTORY_PAGE_SIZE);

  // StockMovement keeps staffId and orderId without relations (staff are never deleted, only disabled).
  const [staff, orders] = await Promise.all([
    db.staff.findMany({
      where: { id: { in: unique(page.map((m) => m.staffId)) } },
      select: { id: true, name: true },
    }),
    db.order.findMany({
      where: { id: { in: unique(page.map((m) => m.orderId)) } },
      select: { id: true, number: true },
    }),
  ]);
  const names = new Map(staff.map((s) => [s.id, s.name]));
  const numbers = new Map(orders.map((o) => [o.id, o.number]));

  return {
    product: { id: product.id, name: product.name },
    variants: variants.map((v) => ({ id: v.id, sku: v.sku, label: v.label })),
    movements: page.map((m) => ({
      id: m.id,
      variantId: m.variantId,
      sku: byId.get(m.variantId)?.sku ?? "",
      variantLabel: byId.get(m.variantId)?.label ?? "",
      change: m.change,
      stockBefore: m.stockBefore,
      stockAfter: m.stockAfter,
      reason: m.reason,
      reasonLabel: STOCK_REASON_LABELS[m.reason],
      who: m.staffId === null ? "System" : (names.get(m.staffId) ?? "Unknown"),
      createdAt: m.createdAt,
      link: linkOf(m, numbers),
      note: m.note,
    })),
    nextCursor: rows.length > STOCK_HISTORY_PAGE_SIZE ? page[page.length - 1].id : null,
  };
}

function linkOf(
  m: { shopSaleId: string | null; orderId: string | null; exchangeId: string | null; receiptId: string | null },
  numbers: Map<string, number>,
): StockMovementLink | null {
  // An exchange replacement also names its order: the exchange is the more precise link.
  if (m.exchangeId) return { kind: "exchange", id: m.exchangeId, label: `Exchange ${m.exchangeId}` };
  if (m.receiptId) return { kind: "receipt", id: m.receiptId, label: `Receipt ${m.receiptId}` };
  if (m.shopSaleId) return { kind: "shopSale", id: m.shopSaleId, label: `Shop sale ${m.shopSaleId}` };
  if (m.orderId) {
    const number = numbers.get(m.orderId);
    return { kind: "order", id: m.orderId, label: number ? `Order IB-${number}` : `Order ${m.orderId}` };
  }
  return null;
}

function unique(ids: (string | null)[]): string[] {
  return [...new Set(ids.filter((id): id is string => id !== null))];
}
