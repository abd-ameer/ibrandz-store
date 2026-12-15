// Test fixture: a minimal Awaiting payment Order row, so holds (FR-PAY-006) can be tested before
// order creation exists (P5). Works in Vitest and Playwright (uses testDb(), not the app's `db`).
import { randomBytes } from "node:crypto";
import { newToken } from "../auth/tokens";
import type { OrderStatus } from "../generated/prisma/client";
import { testDb } from "./staff";

let shared: Promise<{ districtId: string; districtName: string }> | undefined;

/** A fee category and district every test order hangs off. Created once and kept (only test databases have them). */
function sharedDistrict(): Promise<{ districtId: string; districtName: string }> {
  shared ??= (async () => {
    const db = testDb();
    const feeCategory = await db.deliveryFeeCategory.upsert({
      where: { name: "Test fixture fees" },
      update: {},
      create: { name: "Test fixture fees", fee: 400, position: 99 },
    });
    const district = await db.district.upsert({
      where: { name: "Test fixture district" },
      update: {},
      create: { name: "Test fixture district", feeCategoryId: feeCategory.id },
    });
    return { districtId: district.id, districtName: district.name };
  })();
  return shared;
}

export type TestOrderLine = { variantId: string; quantity: number; removedQuantity?: number };

/**
 * Creates an order on a test district. By default it is Awaiting payment with no lines and `createdAt` is now.
 * `status`, `paidAt` and `lines` make a paid order for the Best selling tests (FR-CAT-015): each line copies its
 * variant's SKU and product name and price, as a real order does (FR-ORD-002).
 */
export async function createTestOrder(
  opts: { createdAt?: Date; status?: OrderStatus; paidAt?: Date; lines?: TestOrderLine[] } = {},
): Promise<{ id: string; createdAt: Date }> {
  const { districtId, districtName } = await sharedDistrict();
  const tag = randomBytes(6).toString("hex");
  const email = `order-${tag}@test.ibrandz.lk`;
  const db = testDb();
  const lines = opts.lines ?? [];
  const variants = await db.variant.findMany({
    where: { id: { in: lines.map((l) => l.variantId) } },
    select: { id: true, sku: true, product: { select: { name: true, price: true } } },
  });
  const orderLines = lines.map((line) => {
    const variant = variants.find((v) => v.id === line.variantId);
    if (!variant) throw new Error(`createTestOrder: no variant ${line.variantId}`);
    return {
      variantId: variant.id,
      productName: variant.product.name,
      sku: variant.sku,
      options: [],
      optionsLabel: "",
      unitPrice: variant.product.price,
      quantity: line.quantity,
      lineTotal: variant.product.price * line.quantity,
      removedQuantity: line.removedQuantity ?? 0,
    };
  });
  const subtotal = orderLines.reduce((sum, l) => sum + l.lineTotal, 0) || 1000;
  return db.order.create({
    data: {
      customerName: "Test customer",
      email,
      emailLower: email,
      mobile: "0771234567",
      addressLine1: "1 Test Lane",
      city: "Colombo",
      districtId,
      districtName,
      subtotal,
      deliveryFee: 400,
      total: subtotal + 400,
      cashDue: subtotal + 400,
      accessTokenHash: newToken().hash,
      ...(opts.createdAt ? { createdAt: opts.createdAt } : {}),
      ...(opts.status ? { status: opts.status } : {}),
      ...(opts.paidAt ? { paidAt: opts.paidAt } : {}),
      ...(orderLines.length > 0 ? { lines: { create: orderLines } } : {}),
    },
    select: { id: true, createdAt: true },
  });
}

/**
 * Removes test orders with their lines, holds, "Item missing" flags, their audit rows and the stock movements
 * linked to them. Call before deleteTestVariants() and deleteTestProducts().
 */
export async function deleteTestOrders(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = testDb();
  const holdIds = (await db.hold.findMany({ where: { orderId: { in: ids } }, select: { id: true } })).map(
    (h) => h.id,
  );
  await db.stockMovement.deleteMany({ where: { orderId: { in: ids } } });
  await db.missingItemFlag.deleteMany({ where: { orderId: { in: ids } } });
  await db.auditLog.deleteMany({
    where: {
      OR: [
        { entityType: "Order", entityId: { in: ids } },
        { entityType: "Hold", entityId: { in: holdIds } },
      ],
    },
  });
  await db.hold.deleteMany({ where: { orderId: { in: ids } } });
  await db.orderLine.deleteMany({ where: { orderId: { in: ids } } });
  await db.order.deleteMany({ where: { id: { in: ids } } });
}
