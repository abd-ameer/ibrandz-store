// Test fixture: a minimal Awaiting payment Order row, so holds (FR-PAY-006) can be tested before
// order creation exists (P5). Works in Vitest and Playwright (uses testDb(), not the app's `db`).
import { randomBytes } from "node:crypto";
import { newToken } from "../auth/tokens";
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

/** Creates an Awaiting payment order with no lines. `createdAt` defaults to now. */
export async function createTestOrder(opts: { createdAt?: Date } = {}): Promise<{ id: string; createdAt: Date }> {
  const { districtId, districtName } = await sharedDistrict();
  const tag = randomBytes(6).toString("hex");
  const email = `order-${tag}@test.ibrandz.lk`;
  const order = await testDb().order.create({
    data: {
      customerName: "Test customer",
      email,
      emailLower: email,
      mobile: "0771234567",
      addressLine1: "1 Test Lane",
      city: "Colombo",
      districtId,
      districtName,
      subtotal: 1000,
      deliveryFee: 400,
      total: 1400,
      cashDue: 1400,
      accessTokenHash: newToken().hash,
      ...(opts.createdAt ? { createdAt: opts.createdAt } : {}),
    },
    select: { id: true, createdAt: true },
  });
  return order;
}

/** Removes test orders with their holds and the stock movements linked to them. Call before deleteTestVariants(). */
export async function deleteTestOrders(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = testDb();
  await db.stockMovement.deleteMany({ where: { orderId: { in: ids } } });
  await db.hold.deleteMany({ where: { orderId: { in: ids } } });
  await db.order.deleteMany({ where: { id: { in: ids } } });
}
