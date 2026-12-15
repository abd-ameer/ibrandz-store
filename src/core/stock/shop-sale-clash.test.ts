// FR-INV-004, FR-INV-003 (DEC-187, DEC-188), FR-INV-001: a shop sale line that clashes with a Paid order or a
// live hold, on the real Postgres from docker compose (never mocks).
import { afterAll, describe, expect, it } from "vitest";
import type { SessionStaff } from "../auth/session";
import { createHolds } from "../holds";
import type { OrderStatus } from "../generated/prisma/client";
import { createTestOrder, deleteTestOrders } from "../test/order";
import { createTestProduct, deleteTestProducts } from "../test/product";
import { createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { applyStockMovement } from "./apply-stock-movement";
import { clashMessages, dropLine, onlyInStock, type SaleLine } from "./sale-lines";
import { checkShopSaleClash, saveShopSale, undoShopSale } from "./shop-sale";

const productIds: string[] = [];
const orderIds: string[] = [];
const staffIds: string[] = [];
afterAll(async () => {
  await deleteTestOrders(orderIds);
  await deleteTestProducts(productIds);
  await deleteTestStaff(staffIds);
});

const MINUTE = 60_000;

async function manager(): Promise<SessionStaff> {
  const staff = await createTestStaff({ name: "Nimal Perera" });
  staffIds.push(staff.id);
  return { sessionId: "test", staffId: staff.id, name: staff.name, email: staff.email, role: staff.role };
}

async function give(variantId: string, change: number) {
  await testDb().$transaction((tx) =>
    applyStockMovement(tx, { variantId, change, reason: "INITIAL_IMPORT", staffId: null }),
  );
}

/** A Black / M variant (its product name in front) with `stock` pieces on the shelf count. */
async function blackM(stock: number) {
  const p = await createTestProduct({ sizes: ["M"], colours: ["Black"] });
  productIds.push(p.id);
  if (stock > 0) await give(p.variants[0].id, stock);
  return { id: p.variants[0].id, name: `${p.name} Black / M` };
}

/** An online order with one line of the variant. Its stock was taken off when it was held, so none is taken here. */
async function order(variantId: string, status: OrderStatus, minutesAgo: number, quantity = 1) {
  const createdAt = new Date(Date.now() - minutesAgo * MINUTE);
  const o = await createTestOrder({ status, createdAt, paidAt: createdAt, lines: [{ variantId, quantity }] });
  orderIds.push(o.id);
  const { number } = await testDb().order.findUniqueOrThrow({
    where: { id: o.id },
    select: { number: true },
  });
  return { id: o.id, number };
}

/** A customer paying right now: an Awaiting payment order whose live hold takes the pieces off the stock. */
async function liveHold(variantId: string, quantity = 1, minutesAgo = 1) {
  const o = await createTestOrder({ createdAt: new Date(Date.now() - minutesAgo * MINUTE) });
  orderIds.push(o.id);
  await give(variantId, quantity);
  const { holdIds } = await testDb().$transaction((tx) => createHolds(tx, o.id, [{ variantId, quantity }]));
  return { orderId: o.id, holdId: holdIds[0] };
}

const stockOf = async (variantId: string) =>
  (await testDb().variant.findUniqueOrThrow({ where: { id: variantId } })).stock;

const flagsOf = (orderId: string) =>
  testDb().missingItemFlag.findMany({ where: { orderId }, orderBy: { createdAt: "asc" } });

async function saved(actor: SessionStaff, lines: Parameters<typeof saveShopSale>[1]) {
  const result = await saveShopSale(actor, lines);
  if (!result.ok) throw new Error(result.error);
  return result.shopSaleId;
}

describe("FR-INV-004 clash check", () => {
  it("FR-INV-004: Black / M at 0 because of Paid order IB-100023: the clash message names IB-100023", async () => {
    const actor = await manager();
    const v = await blackM(0);
    const paid = await order(v.id, "PAID", 30);

    const check = await checkShopSaleClash(actor, v.id, 1);
    expect(check).toEqual({
      stock: 0,
      max: 1,
      owners: [{ kind: "order", number: paid.number, quantity: 1 }],
    });
    expect(clashMessages(v.name, check.owners)).toEqual([
      `${v.name} was sold online (order IB-${paid.number}, not packed yet). Keep this piece for that order?`,
    ]);
  });

  it("FR-INV-004 (CR-019): two Paid orders own Black / M: the message names the newer one only", async () => {
    const actor = await manager();
    const v = await blackM(0);
    await order(v.id, "PAID", 60); // older
    const newer = await order(v.id, "PAID", 5);

    const check = await checkShopSaleClash(actor, v.id, 1);
    expect(check.owners).toEqual([{ kind: "order", number: newer.number, quantity: 1 }]);
    expect(clashMessages(v.name, check.owners)[0]).toContain(`(order IB-${newer.number}, not packed yet)`);
  });

  it("FR-INV-004 (CR-019): Black / M at 0 because of a Packed order only: no order is named, the line is capped", async () => {
    const actor = await manager();
    const v = await blackM(0);
    await order(v.id, "PACKED", 30);

    const check = await checkShopSaleClash(actor, v.id, 1);
    expect(check).toEqual({ stock: 0, max: 0, owners: [] });
    expect(onlyInStock(check.stock)).toBe("Only 0 in stock");
    // Without the choice the server refuses the piece too.
    expect(await saveShopSale(actor, [{ variantId: v.id, quantity: 1, alreadySoldInShop: true }])).toEqual({
      ok: false,
      error: `${v.name} has only 0 in stock now. The sale was not saved: check the list and save again.`,
    });
  });

  it('FR-INV-004: with no order or hold, the line is capped with "Only 2 in stock"', async () => {
    const actor = await manager();
    const v = await blackM(2);
    const check = await checkShopSaleClash(actor, v.id, 3);
    expect(check).toEqual({ stock: 2, max: 2, owners: [] });
    expect(onlyInStock(check.stock)).toBe("Only 2 in stock");
  });

  it("FR-INV-004 (DEC-187): a live hold and a Paid order own Black / M: the hold loses the first piece, the order the second", async () => {
    const actor = await manager();
    const v = await blackM(0);
    const paid = await order(v.id, "PAID", 30);
    await liveHold(v.id);

    expect((await checkShopSaleClash(actor, v.id, 1)).owners).toEqual([{ kind: "hold", quantity: 1 }]);
    const both = await checkShopSaleClash(actor, v.id, 2);
    expect(both.owners).toEqual([
      { kind: "hold", quantity: 1 },
      { kind: "order", number: paid.number, quantity: 1 },
    ]);
    expect(clashMessages(v.name, both.owners)).toEqual([
      `${v.name} was sold online (order IB-${paid.number}, not packed yet). Keep this piece for that order?`,
      `${v.name}: A customer is paying for this online right now (up to 10 minutes).`,
    ]);
  });

  it("FR-INV-004: an expired hold not yet released and an Awaiting payment order own nothing", async () => {
    const actor = await manager();
    const v = await blackM(0);
    await liveHold(v.id, 1, 11); // created 11 minutes ago: its 10 minutes are over
    await order(v.id, "AWAITING_PAYMENT", 30);
    expect((await checkShopSaleClash(actor, v.id, 1)).owners).toEqual([]);
  });
});

describe("FR-INV-004 save a clash line", () => {
  it('FR-INV-004: "Already sold in shop" flags IB-100023 "Item missing: Black / M x1" and stock stays 0', async () => {
    const actor = await manager();
    const v = await blackM(0);
    const paid = await order(v.id, "PAID", 30);

    const saleId = await saved(actor, [{ variantId: v.id, quantity: 1, alreadySoldInShop: true }]);
    expect(await stockOf(v.id)).toBe(0);
    expect(await testDb().stockMovement.count({ where: { shopSaleId: saleId } })).toBe(0);

    const flags = await flagsOf(paid.id);
    expect(flags).toHaveLength(1);
    expect(flags[0]).toMatchObject({
      variantId: v.id,
      quantity: 1,
      source: "SHOP_SALE_CLASH",
      staffId: actor.staffId,
      resolvedAt: null,
    });
    const lines = await testDb().shopSaleLine.findMany({ where: { shopSaleId: saleId } });
    expect(lines).toEqual([
      expect.objectContaining({
        id: flags[0].id,
        variantId: v.id,
        quantity: 1,
        clashChoice: "ALREADY_SOLD_IN_SHOP",
        clashOrderId: paid.id,
        clashHoldId: null,
      }),
    ]);
    // Audited on the sale and on the order (FR-ROL-002).
    expect(
      await testDb().auditLog.count({
        where: { entityType: "ShopSale", entityId: saleId, action: "stock.shopSale" },
      }),
    ).toBe(1);
    expect(
      await testDb().auditLog.count({
        where: {
          entityType: "Order",
          entityId: paid.id,
          action: "order.missingItem.add",
          staffId: actor.staffId,
        },
      }),
    ).toBe(1);

    // The order's piece is lost now: a second sale finds no owner and is capped.
    expect(await checkShopSaleClash(actor, v.id, 1)).toEqual({ stock: 0, max: 0, owners: [] });
  });

  it("FR-INV-004: without the choice a line over the stock is still refused", async () => {
    const actor = await manager();
    const v = await blackM(0);
    const paid = await order(v.id, "PAID", 30);
    const result = await saveShopSale(actor, [{ variantId: v.id, quantity: 1 }]);
    expect(result.ok).toBe(false);
    expect(await flagsOf(paid.id)).toEqual([]);
  });

  it("FR-INV-004: stock 1 and a Paid order's piece, 2 sold: the shelf piece is taken (-1) and the order gets Item missing x1", async () => {
    const actor = await manager();
    const v = await blackM(1);
    const paid = await order(v.id, "PAID", 30);

    const saleId = await saved(actor, [{ variantId: v.id, quantity: 2, alreadySoldInShop: true }]);
    expect(await stockOf(v.id)).toBe(0);
    const moves = await testDb().stockMovement.findMany({ where: { shopSaleId: saleId } });
    expect(moves.map((m) => [m.reason, m.change])).toEqual([["SHOP_SALE", -1]]);
    expect((await flagsOf(paid.id)).map((f) => f.quantity)).toEqual([1]);
  });

  it('FR-INV-004: "Keep for online order" drops the line and changes nothing; the other lines still save', async () => {
    const actor = await manager();
    const v = await blackM(0);
    const paid = await order(v.id, "PAID", 30);
    const other = await blackM(3);

    const lines: SaleLine[] = [
      { variantId: other.id, name: other.name, stock: 3, quantity: 1 },
      { variantId: v.id, name: v.name, stock: 0, quantity: 1, soldInShop: { max: 1 } },
    ];
    const kept = dropLine(lines, v.id);
    expect(kept.map((l) => l.variantId)).toEqual([other.id]);

    const saleId = await saved(
      actor,
      kept.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
    );
    expect(await stockOf(other.id)).toBe(2);
    expect(await stockOf(v.id)).toBe(0);
    expect(await flagsOf(paid.id)).toEqual([]);
    expect(
      await testDb().shopSaleLine.findMany({ where: { shopSaleId: saleId }, select: { variantId: true } }),
    ).toEqual([{ variantId: other.id }]);
  });

  it('FR-INV-004: a live hold gives the paying-right-now message; "Already sold in shop" sets soldInShopAt', async () => {
    const actor = await manager();
    const v = await blackM(0);
    const hold = await liveHold(v.id);

    const check = await checkShopSaleClash(actor, v.id, 1);
    expect(clashMessages(v.name, check.owners).join(" ")).toContain(
      "A customer is paying for this online right now (up to 10 minutes)",
    );
    const saleId = await saved(actor, [{ variantId: v.id, quantity: 1, alreadySoldInShop: true }]);
    expect(await stockOf(v.id)).toBe(0);
    const marked = await testDb().hold.findUniqueOrThrow({ where: { id: hold.holdId } });
    expect(marked.status).toBe("HELD");
    expect(marked.soldInShopAt).toBeInstanceOf(Date);
    const line = await testDb().shopSaleLine.findFirstOrThrow({ where: { shopSaleId: saleId } });
    expect(line).toMatchObject({
      clashChoice: "ALREADY_SOLD_IN_SHOP",
      clashHoldId: hold.holdId,
      clashOrderId: null,
    });
    expect(await flagsOf(hold.orderId)).toEqual([]);
  });

  it("FR-INV-004 (DEC-187): two pieces over the stock with a hold and a Paid order: each gets its own mark or flag", async () => {
    const actor = await manager();
    const v = await blackM(0);
    const paid = await order(v.id, "PAID", 30);
    const hold = await liveHold(v.id);

    const saleId = await saved(actor, [{ variantId: v.id, quantity: 2, alreadySoldInShop: true }]);
    expect(await stockOf(v.id)).toBe(0);
    const lines = await testDb().shopSaleLine.findMany({ where: { shopSaleId: saleId } });
    expect(lines.map((l) => [l.quantity, l.clashHoldId, l.clashOrderId]).sort()).toEqual(
      [
        [1, hold.holdId, null],
        [1, null, paid.id],
      ].sort(),
    );
    expect(
      (await testDb().hold.findUniqueOrThrow({ where: { id: hold.holdId } })).soldInShopAt,
    ).toBeInstanceOf(Date);
    expect((await flagsOf(paid.id)).map((f) => f.quantity)).toEqual([1]);
  });
});

describe("FR-INV-001 two clash sales of the same order's piece", () => {
  it('FR-INV-001: two "Already sold in shop" sales at once against one Paid order\'s piece: one saves, one flag', async () => {
    const [a, b] = [await manager(), await manager()];
    const v = await blackM(0);
    const paid = await order(v.id, "PAID", 30);

    const results = await Promise.all([
      saveShopSale(a, [{ variantId: v.id, quantity: 1, alreadySoldInShop: true }]),
      saveShopSale(b, [{ variantId: v.id, quantity: 1, alreadySoldInShop: true }]),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok)).toEqual([
      {
        ok: false,
        error: `${v.name} has only 0 in stock now. The sale was not saved: check the list and save again.`,
      },
    ]);
    expect(await flagsOf(paid.id)).toHaveLength(1);
    expect(await stockOf(v.id)).toBe(0);
  });
});

describe("FR-INV-003 (DEC-188) undo a clash line", () => {
  it("FR-INV-003 (DEC-188): undoing a clash line with an open flag clears the flag and leaves stock unchanged; with the order already handled, stock goes back +1", async () => {
    const actor = await manager();

    // Flag still open: cleared, no stock change.
    const open = await blackM(0);
    const paidA = await order(open.id, "PAID", 30);
    const saleA = await saved(actor, [{ variantId: open.id, quantity: 1, alreadySoldInShop: true }]);
    expect(await undoShopSale(actor, saleA)).toEqual({ ok: true, pieces: 0, returned: 1 });
    expect(await stockOf(open.id)).toBe(0);
    const [cleared] = await flagsOf(paidA.id);
    expect(cleared.resolvedAt).toBeInstanceOf(Date);
    expect(await testDb().stockMovement.count({ where: { shopSaleId: saleA } })).toBe(0);
    expect(
      await testDb().auditLog.count({
        where: { entityType: "Order", entityId: paidA.id, action: "order.missingItem.clear" },
      }),
    ).toBe(1);

    // Staff already handled it (removed the item or cancelled the order): stock +1, "Shop sale undone".
    const handled = await blackM(0);
    const paidB = await order(handled.id, "PAID", 30);
    const saleB = await saved(actor, [{ variantId: handled.id, quantity: 1, alreadySoldInShop: true }]);
    await testDb().missingItemFlag.updateMany({
      where: { orderId: paidB.id },
      data: { resolvedAt: new Date() },
    });
    expect(await undoShopSale(actor, saleB)).toEqual({ ok: true, pieces: 1, returned: 0 });
    expect(await stockOf(handled.id)).toBe(1);
    const moves = await testDb().stockMovement.findMany({ where: { shopSaleId: saleB } });
    expect(moves.map((m) => [m.reason, m.change, m.stockBefore, m.stockAfter])).toEqual([
      ["SHOP_SALE_UNDONE", 1, 0, 1],
    ]);
  });

  it("FR-INV-003 (DEC-188): undoing a clash line on a live hold clears the hold mark and leaves stock unchanged; the shelf piece goes back", async () => {
    const actor = await manager();
    const v = await blackM(1);
    const hold = await liveHold(v.id);

    const saleId = await saved(actor, [{ variantId: v.id, quantity: 2, alreadySoldInShop: true }]);
    expect(await stockOf(v.id)).toBe(0);
    expect(await undoShopSale(actor, saleId)).toEqual({ ok: true, pieces: 1, returned: 1 });
    expect(await stockOf(v.id)).toBe(1);
    const after = await testDb().hold.findUniqueOrThrow({ where: { id: hold.holdId } });
    expect(after).toMatchObject({ status: "HELD", soldInShopAt: null });
  });
});
