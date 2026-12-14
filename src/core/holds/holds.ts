// FR-PAY-006, FR-INV-001: stock held for 10 minutes while the customer pays.
// A hold is a Hold row plus applyStockMovement(ORDER_HOLD, -qty). Release is HOLD_RELEASED, +qty.
// Convert (on Paid) changes no stock. Each hold settles once: settling is one conditional UPDATE on
// `Hold.status = 'HELD'`, so a second release, a release after convert, or two cron runs at once change nothing.
import "server-only";
import { db } from "../db";
import type { Prisma } from "../generated/prisma/client";
import { applyStockMovement, InvalidStockMovementError } from "../stock/apply-stock-movement";

/** FR-PAY-006: a hold lasts 10 minutes from the moment the order was created. */
export const HOLD_MINUTES = 10;

export type HoldLine = { variantId: string; quantity: number };

function assertTransaction(tx: Prisma.TransactionClient, name: string) {
  // Prisma's transaction client has no $connect; the root client does.
  if (typeof (tx as { $connect?: unknown }).$connect === "function") {
    throw new InvalidStockMovementError(`${name} must run inside db.$transaction`);
  }
}

// Variants are always locked in the same order, so two orders holding the same variants cannot deadlock.
const byVariant = <T extends { variantId: string }>(rows: T[]) =>
  [...rows].sort((a, b) => (a.variantId < b.variantId ? -1 : a.variantId > b.variantId ? 1 : 0));

/**
 * Holds every line of an order, all or nothing, inside the caller's transaction (the one that creates the order).
 * Throws InsufficientStockError if any line has too little stock: the caller lets its transaction roll back,
 * so nothing is held and nothing is written.
 */
export async function createHolds(
  tx: Prisma.TransactionClient,
  orderId: string,
  lines: HoldLine[],
): Promise<{ expiresAt: Date; holdIds: string[] }> {
  assertTransaction(tx, "createHolds");
  if (lines.length === 0) throw new InvalidStockMovementError("An order needs at least one line to hold");
  for (const line of lines) {
    if (!Number.isSafeInteger(line.quantity) || line.quantity < 1) {
      throw new InvalidStockMovementError("A hold quantity must be a whole number of at least 1");
    }
  }
  const order = await tx.order.findUnique({ where: { id: orderId }, select: { createdAt: true } });
  if (!order) throw new InvalidStockMovementError(`Order ${orderId} does not exist`);
  const expiresAt = new Date(order.createdAt.getTime() + HOLD_MINUTES * 60_000);

  const holdIds: string[] = [];
  for (const line of byVariant(lines)) {
    const hold = await tx.hold.create({
      data: { orderId, variantId: line.variantId, quantity: line.quantity, expiresAt },
      select: { id: true },
    });
    await applyStockMovement(tx, {
      variantId: line.variantId,
      change: -line.quantity,
      reason: "ORDER_HOLD",
      staffId: null,
      orderId,
      holdId: hold.id,
    });
    holdIds.push(hold.id);
  }
  return { expiresAt, holdIds };
}

/** Marks the matching HELD holds RELEASED and gives their stock back. Returns how many holds it released. */
async function releaseWhere(tx: Prisma.TransactionClient, where: Prisma.HoldWhereInput): Promise<number> {
  const released = await tx.hold.updateManyAndReturn({
    where: { ...where, status: "HELD" },
    data: { status: "RELEASED", settledAt: new Date() },
    select: { id: true, orderId: true, variantId: true, quantity: true },
  });
  for (const hold of byVariant(released)) {
    await applyStockMovement(tx, {
      variantId: hold.variantId,
      change: hold.quantity,
      reason: "HOLD_RELEASED",
      staffId: null,
      orderId: hold.orderId,
      holdId: hold.id,
    });
  }
  return released.length;
}

/**
 * Releases an order's live holds and gives the stock back (failed or cancelled payment, expiry).
 * Holds already released or converted are left alone. Returns how many holds it released.
 */
export async function releaseHolds(tx: Prisma.TransactionClient, orderId: string): Promise<number> {
  assertTransaction(tx, "releaseHolds");
  return releaseWhere(tx, { orderId });
}

/**
 * The order is Paid: its live holds become the sale. Stock does not change (it was taken off when held).
 * Returns how many holds it converted; fewer than the order's lines means some were already released.
 */
export async function convertHolds(tx: Prisma.TransactionClient, orderId: string): Promise<number> {
  assertTransaction(tx, "convertHolds");
  const { count } = await tx.hold.updateMany({
    where: { orderId, status: "HELD" },
    data: { status: "CONVERTED", settledAt: new Date() },
  });
  return count;
}

/**
 * Releases every hold whose 10 minutes are up (`expiresAt <= now`), one transaction per order.
 * Runs from /api/cron/release-holds. Safe to run several times at once: each hold is released once.
 * P5 adds setting the order to Expired, P6 the credit hold, in the same per-order transaction.
 */
export async function releaseExpiredHolds(
  now: Date = new Date(),
): Promise<{ orders: number; holds: number; failed: number }> {
  const due = await db.hold.findMany({
    where: { status: "HELD", expiresAt: { lte: now } },
    distinct: ["orderId"],
    select: { orderId: true },
  });
  let orders = 0;
  let holds = 0;
  let failed = 0;
  for (const { orderId } of due) {
    try {
      const released = await db.$transaction((tx) => releaseWhere(tx, { orderId, expiresAt: { lte: now } }));
      if (released > 0) orders += 1;
      holds += released;
    } catch (error) {
      // One bad order must not stop the others; the next run tries it again.
      failed += 1;
      console.error(`releaseExpiredHolds: order ${orderId} failed`, error);
    }
  }
  return { orders, holds, failed };
}
