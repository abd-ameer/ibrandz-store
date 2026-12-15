// FR-INV-001, FR-INV-002, NFR-TECH-001: the only code that writes `Variant.stock`.
// One conditional UPDATE (never below 0) plus one StockMovement row, inside the caller's transaction.
// It does not import `db` or `server-only`, so the Playwright fixtures can also use it; callers pass the transaction.
import type { Prisma } from "../generated/prisma/client";
import type { StockReason } from "../generated/prisma/enums";

export type StockMovementInput = {
  variantId: string;
  /** Pieces added (positive) or taken off (negative). 0 only for DAMAGED_OR_LOST (FR-INV-009 record). */
  change: number;
  reason: StockReason;
  /** The staff member who made the change; null means "System". */
  staffId: string | null;
  /** Free text. Required for OTHER. */
  note?: string | null;
  shopSaleId?: string | null;
  orderId?: string | null;
  exchangeId?: string | null;
  holdId?: string | null;
  /** FR-INV-007: the Receive stock delivery (StockReceipt) a NEW_STOCK line belongs to. */
  receiptId?: string | null;
};

export type StockMovementResult = {
  movementId: string;
  stockBefore: number;
  stockAfter: number;
};

type Direction = "UP" | "DOWN" | "EITHER";

/** FR-INV-002 reason table: which way each reason may move stock. */
export const STOCK_REASON_DIRECTION: Record<StockReason, Direction> = {
  SHOP_SALE: "DOWN",
  SHOP_SALE_UNDONE: "UP",
  NEW_STOCK: "UP",
  COUNT_CORRECTION: "EITHER",
  DAMAGED_OR_LOST: "DOWN",
  RETURNED_TO_STOCK: "UP",
  EXCHANGE_REPLACEMENT: "DOWN",
  ORDER_HOLD: "DOWN",
  HOLD_RELEASED: "UP",
  ORDER_CANCELLED: "UP",
  INITIAL_IMPORT: "UP",
  OTHER: "EITHER",
};

/** A decrease asked for more pieces than the variant has. Nothing was written. */
export class InsufficientStockError extends Error {
  constructor(
    readonly variantId: string,
    readonly requested: number,
    /** Stock seen just after the refused update; for messages only, it may change at any moment. */
    readonly available: number,
  ) {
    super(`Not enough stock for variant ${variantId}: asked for ${requested}, ${available} available`);
    this.name = "InsufficientStockError";
  }
}

/** The call broke a FR-INV-002 rule (direction, zero change, missing note) or the variant does not exist. */
export class InvalidStockMovementError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidStockMovementError";
  }
}

function checkInput(m: StockMovementInput): string | null {
  const direction = STOCK_REASON_DIRECTION[m.reason];
  if (!direction) return `Unknown stock reason ${String(m.reason)}`;
  if (!Number.isSafeInteger(m.change)) return "Stock change must be a whole number";
  if (m.change === 0) {
    return m.reason === "DAMAGED_OR_LOST" ? null : "A change of 0 is only allowed for Damaged or lost";
  }
  if (direction === "UP" && m.change < 0) return `Reason ${m.reason} can only add stock`;
  if (direction === "DOWN" && m.change > 0) return `Reason ${m.reason} can only take stock off`;
  if (m.reason === "OTHER" && !m.note?.trim()) return "Reason Other needs a note";
  return null;
}

/**
 * Changes one variant's stock and records the movement, inside the caller's transaction:
 *
 *   await db.$transaction(async (tx) => { await applyStockMovement(tx, { ... }); await audit(tx, ...); });
 *
 * The UPDATE only matches when the result stays at 0 or above, so two buyers of the last piece can never
 * both succeed (FR-INV-001). It locks the row until the transaction ends. On any error nothing is written,
 * and the caller's transaction should be left to roll back. Callers write their own `audit()` entry.
 */
export async function applyStockMovement(
  tx: Prisma.TransactionClient,
  m: StockMovementInput,
): Promise<StockMovementResult> {
  // Prisma's transaction client has no $connect; the root client does. (Tested in apply-stock-movement.test.ts.)
  if (typeof (tx as { $connect?: unknown }).$connect === "function") {
    throw new InvalidStockMovementError("applyStockMovement must run inside db.$transaction");
  }
  const problem = checkInput(m);
  if (problem) throw new InvalidStockMovementError(problem);

  const rows = await tx.$queryRaw<{ stock: number }[]>`
    UPDATE "Variant"
    SET "stock" = "stock" + ${m.change}, "updatedAt" = now()
    WHERE "id" = ${m.variantId} AND "stock" + ${m.change} >= 0
    RETURNING "stock"`;

  if (rows.length === 0) {
    const variant = await tx.variant.findUnique({ where: { id: m.variantId }, select: { stock: true } });
    if (!variant) throw new InvalidStockMovementError(`Variant ${m.variantId} does not exist`);
    throw new InsufficientStockError(m.variantId, -m.change, variant.stock);
  }

  const stockAfter = Number(rows[0].stock);
  const stockBefore = stockAfter - m.change;
  const movement = await tx.stockMovement.create({
    data: {
      variantId: m.variantId,
      change: m.change,
      stockBefore,
      stockAfter,
      reason: m.reason,
      staffId: m.staffId,
      note: m.note?.trim() || null,
      shopSaleId: m.shopSaleId ?? null,
      orderId: m.orderId ?? null,
      exchangeId: m.exchangeId ?? null,
      holdId: m.holdId ?? null,
      receiptId: m.receiptId ?? null,
    },
    select: { id: true },
  });
  return { movementId: movement.id, stockBefore, stockAfter };
}
