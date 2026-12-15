// FR-INV-007, FR-INV-002, FR-INV-001: Receive stock on the real Postgres from docker compose (never mocks).
import { afterAll, describe, expect, it } from "vitest";
import { ForbiddenError } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { createTestProduct, deleteTestProducts } from "../test/product";
import { createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { receiveStock } from "./receive";

const productIds: string[] = [];
const staffIds: string[] = [];
afterAll(async () => {
  await deleteTestProducts(productIds);
  await deleteTestStaff(staffIds);
});

async function manager(): Promise<SessionStaff> {
  const staff = await createTestStaff({ name: "Nimal Perera" });
  staffIds.push(staff.id);
  return { sessionId: "test", staffId: staff.id, name: staff.name, email: staff.email, role: staff.role };
}

async function product(sizes: string[], colours: string[]) {
  const p = await createTestProduct({ sizes, colours });
  productIds.push(p.id);
  return p;
}

const stockOf = async (variantId: string) =>
  (await testDb().variant.findUniqueOrThrow({ where: { id: variantId } })).stock;

const movementsOf = (variantIds: string[]) =>
  testDb().stockMovement.findMany({ where: { variantId: { in: variantIds } }, orderBy: { change: "asc" } });

describe("FR-INV-007 receive stock", () => {
  it("FR-INV-007: White / M at 0, receive 5 and save: stock 5, one NEW_STOCK movement with a receipt ID", async () => {
    const actor = await manager();
    const shirt = await product(["M"], ["White"]);
    const whiteM = shirt.variants[0].id;
    expect(await stockOf(whiteM)).toBe(0);

    const result = await receiveStock(actor, [{ variantId: whiteM, quantity: 5 }]);
    expect(result).toEqual({ ok: true, receiptId: expect.any(String), pieces: 5 });
    if (!result.ok) return;
    expect(await stockOf(whiteM)).toBe(5);

    const moves = await movementsOf([whiteM]);
    expect(moves).toHaveLength(1);
    expect(moves[0]).toMatchObject({
      change: 5,
      stockBefore: 0,
      stockAfter: 5,
      reason: "NEW_STOCK",
      staffId: actor.staffId,
      receiptId: result.receiptId,
      shopSaleId: null,
    });
    const receipt = await testDb().stockReceipt.findUniqueOrThrow({ where: { id: result.receiptId } });
    expect(receipt.staffId).toBe(actor.staffId);

    // FR-ROL-002: one audit row for the whole receipt.
    const audits = await testDb().auditLog.findMany({
      where: { entityType: "StockReceipt", entityId: result.receiptId },
    });
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ action: "stock.receive", staffId: actor.staffId, outcome: "OK" });
  });

  it("FR-INV-007: a delivery of three products saves one receipt and three movements sharing its ID", async () => {
    const actor = await manager();
    const shirt = await product(["M"], ["Black"]);
    const chino = await product(["32"], ["Navy"]);
    const polo = await product(["L"], ["White"]);
    const ids = [shirt.variants[0].id, chino.variants[0].id, polo.variants[0].id];
    await receiveStock(actor, [{ variantId: ids[2], quantity: 1 }]); // polo already has 1

    const result = await receiveStock(actor, [
      { variantId: ids[0], quantity: 2 },
      { variantId: ids[1], quantity: 3 },
      { variantId: ids[2], quantity: 4 },
      { variantId: ids[0], quantity: 1 }, // the same box twice is one line
    ]);
    expect(result).toMatchObject({ ok: true, pieces: 10 });
    if (!result.ok) return;
    expect([await stockOf(ids[0]), await stockOf(ids[1]), await stockOf(ids[2])]).toEqual([3, 3, 5]);

    const moves = (await movementsOf(ids)).filter((m) => m.receiptId === result.receiptId);
    expect(moves.map((m) => [m.variantId, m.change, m.stockBefore, m.stockAfter, m.reason]).sort()).toEqual(
      [
        [ids[0], 3, 0, 3, "NEW_STOCK"],
        [ids[1], 3, 0, 3, "NEW_STOCK"],
        [ids[2], 4, 1, 5, "NEW_STOCK"],
      ].sort(),
    );
    expect(await testDb().stockMovement.count({ where: { receiptId: result.receiptId } })).toBe(3);
  });

  it("FR-INV-007: no stock cap: receiving more than the box has is fine", async () => {
    const actor = await manager();
    const shirt = await product(["S"], ["Black"]);
    const result = await receiveStock(actor, [{ variantId: shirt.variants[0].id, quantity: 120 }]);
    expect(result.ok).toBe(true);
    expect(await stockOf(shirt.variants[0].id)).toBe(120);
  });

  it("FR-INV-007: refuses, writing nothing: no lines, a quantity under 1 or not whole, an unknown or switched-off variant", async () => {
    const actor = await manager();
    const shirt = await product(["M", "L"], ["Grey"]);
    const [greyM, greyL] = shirt.variants.map((v) => v.id);
    await testDb().variant.update({ where: { id: greyL }, data: { enabled: false } });
    const receiptsBefore = await testDb().stockReceipt.count({ where: { staffId: actor.staffId } });

    expect(await receiveStock(actor, [])).toEqual({ ok: false, error: "Add at least one item to the delivery." });
    for (const quantity of [0, -2, 1.5, Number.NaN]) {
      expect(await receiveStock(actor, [{ variantId: greyM, quantity }])).toEqual({
        ok: false,
        error: "Each quantity must be a whole number of 1 or more.",
      });
    }
    expect(
      await receiveStock(actor, [
        { variantId: greyM, quantity: 2 },
        { variantId: "no-such-variant", quantity: 1 },
      ]),
    ).toEqual({ ok: false, error: "An item on the list was not found. Search for it again." });
    expect(
      await receiveStock(actor, [
        { variantId: greyM, quantity: 2 },
        { variantId: greyL, quantity: 1 },
      ]),
    ).toEqual({ ok: false, error: `${shirt.name} Grey / L is switched off.` });

    expect(await stockOf(greyM)).toBe(0);
    expect(await movementsOf([greyM, greyL])).toHaveLength(0);
    expect(await testDb().stockReceipt.count({ where: { staffId: actor.staffId } })).toBe(receiptsBefore);
  });

  it("FR-INV-007, FR-ROL-001: checks the role again (Receive is grouped with Adjust, 01 §4)", async () => {
    const shirt = await product(["M"], ["Black"]);
    // Both roles may receive today; a role outside the 01 §4 "stock.adjust" row is refused.
    const nobody = { ...(await manager()), role: "NOBODY" as SessionStaff["role"] };
    await expect(receiveStock(nobody, [{ variantId: shirt.variants[0].id, quantity: 1 }])).rejects.toThrow(
      ForbiddenError,
    );
    expect(await stockOf(shirt.variants[0].id)).toBe(0);
  });
});
