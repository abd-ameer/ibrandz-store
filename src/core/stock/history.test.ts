// FR-INV-002: a product's stock history, on the real Postgres (never mocks).
import { afterAll, describe, expect, it } from "vitest";
import type { SessionStaff } from "../auth/session";
import type { StockReason } from "../generated/prisma/enums";
import { createTestOrder, deleteTestOrders } from "../test/order";
import { createTestProduct, deleteTestProducts } from "../test/product";
import { createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { applyStockMovement, type StockMovementInput } from "./apply-stock-movement";
import { listStockMovements, STOCK_HISTORY_PAGE_SIZE } from "./history";
import { receiveStock } from "./receive";

const productIds: string[] = [];
const staffIds: string[] = [];
const orderIds: string[] = [];
const shopSaleIds: string[] = [];
afterAll(async () => {
  await deleteTestOrders(orderIds);
  await deleteTestProducts(productIds);
  await testDb().shopSale.deleteMany({ where: { id: { in: shopSaleIds } } });
  await deleteTestStaff(staffIds);
});

async function actor(role: SessionStaff["role"] = "STORE_MANAGER"): Promise<SessionStaff> {
  // Only one Owner may exist (FR-ADM-004): the role is set on the session only.
  const s = await createTestStaff({ name: "History Staff" });
  staffIds.push(s.id);
  return { sessionId: "test", staffId: s.id, name: s.name, email: s.email, role };
}

async function product() {
  const p = await createTestProduct({ sizes: ["M", "L"], colours: ["Black"] });
  productIds.push(p.id);
  return p;
}

/** Saves movements through the stock service, one second apart from `start`, oldest first. */
async function move(start: Date, inputs: StockMovementInput[]): Promise<string[]> {
  const db = testDb();
  const ids: string[] = [];
  for (const [i, input] of inputs.entries()) {
    const { movementId } = await db.$transaction((tx) => applyStockMovement(tx, input));
    await db.stockMovement.update({
      where: { id: movementId },
      data: { createdAt: new Date(start.getTime() + i * 1000) },
    });
    ids.push(movementId);
  }
  return ids;
}

const START = new Date("2026-12-11T08:33:00Z");

describe("FR-INV-002 stock history", () => {
  it("FR-INV-002: movements show newest first with before and after, reason, who and when", async () => {
    const p = await product();
    const [blackM] = p.variants;
    const staff = await actor();
    const ids = await move(START, [
      { variantId: blackM.id, change: 5, reason: "INITIAL_IMPORT", staffId: null },
      { variantId: blackM.id, change: -2, reason: "DAMAGED_OR_LOST", staffId: staff.staffId },
      {
        variantId: blackM.id,
        change: 1,
        reason: "OTHER",
        staffId: staff.staffId,
        note: "Found in back room",
      },
    ]);

    for (const role of ["STORE_MANAGER", "OWNER"] as const) {
      const history = await listStockMovements(await actor(role), { productId: p.id });
      expect(history!.product).toEqual({ id: p.id, name: p.name });
      expect(history!.variants.map((v) => v.label)).toEqual(["Black / M", "Black / L"]);
      expect(history!.movements.map((m) => m.id)).toEqual([...ids].reverse());
      expect(history!.movements[1]).toMatchObject({
        sku: blackM.sku,
        variantLabel: "Black / M",
        change: -2,
        stockBefore: 5,
        stockAfter: 3,
        reason: "DAMAGED_OR_LOST",
        reasonLabel: "Damaged or lost",
        who: staff.name,
        createdAt: new Date(START.getTime() + 1000),
        link: null,
        note: null,
      });
      expect(history!.movements[0]).toMatchObject({
        stockBefore: 3,
        stockAfter: 4,
        note: "Found in back room",
      });
      expect(history!.nextCursor).toBeNull();
    }
    expect(await listStockMovements(await actor(), { productId: "nope" })).toBeNull();
  });

  it('FR-INV-002: a movement with no staff shows "System"; a shop sale movement shows its shop sale ID', async () => {
    const p = await product();
    const [blackM] = p.variants;
    const staff = await actor();
    const sale = await testDb().shopSale.create({ data: { staffId: staff.staffId }, select: { id: true } });
    shopSaleIds.push(sale.id);
    const order = await createTestOrder();
    orderIds.push(order.id);
    const { number } = await testDb().order.findUniqueOrThrow({
      where: { id: order.id },
      select: { number: true },
    });

    await move(START, [
      { variantId: blackM.id, change: 4, reason: "INITIAL_IMPORT", staffId: null },
      { variantId: blackM.id, change: -1, reason: "SHOP_SALE", staffId: staff.staffId, shopSaleId: sale.id },
      { variantId: blackM.id, change: -1, reason: "ORDER_HOLD", staffId: null, orderId: order.id },
    ]);
    const [hold, shopSale, initial] = (await listStockMovements(staff, { productId: p.id }))!.movements;
    expect(initial).toMatchObject({ who: "System", reasonLabel: "Initial import", link: null });
    expect(shopSale).toMatchObject({
      who: staff.name,
      reasonLabel: "Shop sale",
      link: { kind: "shopSale", id: sale.id, label: `Shop sale ${sale.id}` },
    });
    expect(hold).toMatchObject({
      who: "System",
      reasonLabel: "Online order (hold)",
      link: { kind: "order", id: order.id, label: `Order IB-${number}` },
    });
  });

  it("FR-INV-002: stock history shows the receipt ID as the link", async () => {
    const p = await product();
    const [blackM, blackL] = p.variants;
    const staff = await actor();
    const received = await receiveStock(staff, [
      { variantId: blackM.id, quantity: 5 },
      { variantId: blackL.id, quantity: 2 },
    ]);
    if (!received.ok) throw new Error(received.error);

    const { movements } = (await listStockMovements(staff, { productId: p.id }))!;
    expect(movements).toHaveLength(2);
    for (const m of movements) {
      expect(m).toMatchObject({
        who: staff.name,
        reasonLabel: "New stock arrived",
        link: { kind: "receipt", id: received.receiptId, label: `Receipt ${received.receiptId}` },
      });
    }
  });

  it("FR-INV-002: filtering by variant and by reason narrows the list", async () => {
    const p = await product();
    const [blackM, blackL] = p.variants;
    const staff = await actor();
    const other = await product(); // another product's movements never show
    await move(START, [
      { variantId: blackM.id, change: 5, reason: "INITIAL_IMPORT", staffId: null },
      { variantId: blackL.id, change: 3, reason: "INITIAL_IMPORT", staffId: null },
      { variantId: blackM.id, change: 2, reason: "NEW_STOCK", staffId: staff.staffId },
      { variantId: blackL.id, change: -1, reason: "DAMAGED_OR_LOST", staffId: staff.staffId },
      { variantId: other.variants[0].id, change: 9, reason: "INITIAL_IMPORT", staffId: null },
    ]);
    const list = async (filter: { variantId?: string; reason?: StockReason }) =>
      (await listStockMovements(staff, { productId: p.id, ...filter }))!.movements.map(
        (m) => `${m.sku} ${m.reason} ${m.change}`,
      );

    expect(await list({})).toHaveLength(4);
    expect(await list({ variantId: blackM.id })).toEqual([
      `${blackM.sku} NEW_STOCK 2`,
      `${blackM.sku} INITIAL_IMPORT 5`,
    ]);
    expect(await list({ reason: "INITIAL_IMPORT" })).toEqual([
      `${blackL.sku} INITIAL_IMPORT 3`,
      `${blackM.sku} INITIAL_IMPORT 5`,
    ]);
    expect(await list({ variantId: blackL.id, reason: "DAMAGED_OR_LOST" })).toEqual([
      `${blackL.sku} DAMAGED_OR_LOST -1`,
    ]);
    expect(await list({ variantId: other.variants[0].id })).toEqual([]);
  });

  it("FR-INV-002: the history comes a page at a time, newest first, without gaps or repeats", async () => {
    const p = await product();
    const [blackM] = p.variants;
    const staff = await actor();
    // All in one transaction, so many share a time: the order still holds (by id within a time).
    const total = STOCK_HISTORY_PAGE_SIZE + 3;
    await testDb().$transaction(async (tx) => {
      for (let i = 0; i < total; i++)
        await applyStockMovement(tx, {
          variantId: blackM.id,
          change: 1,
          reason: "NEW_STOCK",
          staffId: staff.staffId,
        });
    });

    const first = (await listStockMovements(staff, { productId: p.id }))!;
    expect(first.movements).toHaveLength(STOCK_HISTORY_PAGE_SIZE);
    expect(first.nextCursor).not.toBeNull();
    const second = (await listStockMovements(staff, { productId: p.id, cursor: first.nextCursor! }))!;
    expect(second.movements).toHaveLength(3);
    expect(second.nextCursor).toBeNull();

    const all = await testDb().stockMovement.findMany({
      where: { variantId: blackM.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { id: true },
    });
    expect([...first.movements, ...second.movements].map((m) => m.id)).toEqual(all.map((m) => m.id));
    expect(new Set(all.map((m) => m.id)).size).toBe(total);
  });
});
