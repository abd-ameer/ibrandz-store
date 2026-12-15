// FR-INV-006, FR-INV-002, FR-INV-001: Adjust stock on the real Postgres from docker compose (never mocks).
import { afterAll, describe, expect, it } from "vitest";
import type { SessionStaff } from "../auth/session";
import { createTestProduct, deleteTestProducts } from "../test/product";
import { createTestStaff, deleteTestStaff, testDb, type TestStaff } from "../test/staff";
import { adjustStock } from "./adjust-stock";
import { applyStockMovement } from "./apply-stock-movement";

const productIds: string[] = [];
const staffIds: string[] = [];
afterAll(async () => {
  await deleteTestProducts(productIds);
  await deleteTestStaff(staffIds);
});

async function manager(): Promise<{ staff: TestStaff; actor: SessionStaff }> {
  const staff = await createTestStaff({ name: "Nimal Perera" });
  staffIds.push(staff.id);
  const actor: SessionStaff = {
    sessionId: "test",
    staffId: staff.id,
    name: staff.name,
    email: staff.email,
    role: staff.role,
  };
  return { staff, actor };
}

/** White / L with `stock` pieces (put in as INITIAL_IMPORT, like the import does). */
async function whiteL(stock: number) {
  const product = await createTestProduct({ sizes: ["L"], colours: ["White"] });
  productIds.push(product.id);
  const variantId = product.variants[0].id;
  if (stock > 0) {
    await testDb().$transaction((tx) =>
      applyStockMovement(tx, { variantId, change: stock, reason: "INITIAL_IMPORT", staffId: null }),
    );
  }
  return { productId: product.id, variantId };
}

async function stockOf(variantId: string) {
  return (await testDb().variant.findUniqueOrThrow({ where: { id: variantId } })).stock;
}

function staffMovements(variantId: string) {
  return testDb().stockMovement.findMany({
    where: { variantId, NOT: { reason: "INITIAL_IMPORT" } },
    orderBy: { createdAt: "asc" },
  });
}

describe("FR-INV-006 adjust stock", () => {
  it("FR-INV-006: White / L from 5 to 3 with no reason is not saved and asks to choose a reason", async () => {
    const { actor } = await manager();
    const { variantId } = await whiteL(5);
    const result = await adjustStock(actor, { variantId, newStock: 3, expectedStock: 5, reason: "" });
    expect(result).toEqual({ ok: false, errors: { reason: "Choose a reason" } });
    expect(await stockOf(variantId)).toBe(5);
    expect(await staffMovements(variantId)).toHaveLength(0);
  });

  it("FR-INV-006: saved with Damaged or lost, a -2 movement with the staff member's name and an audit row", async () => {
    const { staff, actor } = await manager();
    const { productId, variantId } = await whiteL(5);
    const result = await adjustStock(actor, {
      variantId,
      newStock: 3,
      expectedStock: 5,
      reason: "DAMAGED_OR_LOST",
    });
    expect(result).toEqual({ ok: true, productId, stockBefore: 5, stockAfter: 3 });
    expect(await stockOf(variantId)).toBe(3);

    const moves = await staffMovements(variantId);
    expect(moves).toHaveLength(1);
    expect(moves[0]).toMatchObject({
      change: -2,
      stockBefore: 5,
      stockAfter: 3,
      reason: "DAMAGED_OR_LOST",
      staffId: staff.id,
      note: null,
    });
    const who = await testDb().staff.findUniqueOrThrow({ where: { id: moves[0].staffId! } });
    expect(who.name).toBe("Nimal Perera");

    const audits = await testDb().auditLog.findMany({
      where: { entityType: "Variant", entityId: variantId },
    });
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ staffId: staff.id, action: "stock.adjust", outcome: "OK" });
    expect(audits[0].before).toEqual({ stock: 5 });
    expect(audits[0].after).toMatchObject({ stock: 3, change: -2, reason: "DAMAGED_OR_LOST" });
  });

  it("FR-INV-006: the - and + buttons send a change; New stock arrived adds pieces", async () => {
    const { actor } = await manager();
    const { variantId } = await whiteL(2);
    const result = await adjustStock(actor, { variantId, change: 4, reason: "NEW_STOCK" });
    expect(result).toMatchObject({ ok: true, stockBefore: 2, stockAfter: 6 });
    expect(await stockOf(variantId)).toBe(6);
  });

  it("FR-INV-006: Other without a note is refused; with a note it is saved with the note", async () => {
    const { actor } = await manager();
    const { variantId } = await whiteL(5);
    const refused = await adjustStock(actor, { variantId, change: -1, reason: "OTHER", note: "   " });
    expect(refused).toEqual({ ok: false, errors: { note: "Add a note for Other" } });
    expect(await stockOf(variantId)).toBe(5);

    const saved = await adjustStock(actor, {
      variantId,
      change: -1,
      reason: "OTHER",
      note: " Photo sample ",
    });
    expect(saved).toMatchObject({ ok: true, stockAfter: 4 });
    expect((await staffMovements(variantId))[0]).toMatchObject({ reason: "OTHER", note: "Photo sample" });
  });

  it("FR-INV-006: a decrease below 0 is refused and nothing is written", async () => {
    const { actor } = await manager();
    const { variantId } = await whiteL(2);
    const byChange = await adjustStock(actor, { variantId, change: -3, reason: "DAMAGED_OR_LOST" });
    expect(byChange).toEqual({ ok: false, error: "Stock cannot go below 0. There are 2 in stock." });
    const byNumber = await adjustStock(actor, {
      variantId,
      newStock: -1,
      expectedStock: 2,
      reason: "COUNT_CORRECTION",
    });
    expect(byNumber).toEqual({ ok: false, errors: { stock: "Stock cannot go below 0." } });
    expect(await stockOf(variantId)).toBe(2);
    expect(await staffMovements(variantId)).toHaveLength(0);
    expect(await testDb().auditLog.count({ where: { entityType: "Variant", entityId: variantId } })).toBe(0);
  });

  it("FR-INV-002: only staff reasons are accepted, and each in its own direction", async () => {
    const { actor } = await manager();
    const { variantId } = await whiteL(5);
    for (const reason of ["SHOP_SALE", "ORDER_HOLD", "HOLD_RELEASED", "ORDER_CANCELLED", "INITIAL_IMPORT"]) {
      expect(await adjustStock(actor, { variantId, change: -1, reason })).toEqual({
        ok: false,
        errors: { reason: "Choose a reason" },
      });
    }
    expect(await adjustStock(actor, { variantId, change: 1, reason: "DAMAGED_OR_LOST" })).toEqual({
      ok: false,
      errors: { reason: "Damaged or lost can only take stock off." },
    });
    expect(await adjustStock(actor, { variantId, change: -1, reason: "NEW_STOCK" })).toEqual({
      ok: false,
      errors: { reason: "New stock arrived can only add stock." },
    });
    expect(
      await adjustStock(actor, { variantId, newStock: 5, expectedStock: 5, reason: "OTHER", note: "x" }),
    ).toEqual({ ok: false, errors: { stock: "The stock is unchanged." } });
    expect(await stockOf(variantId)).toBe(5);
  });

  it("FR-INV-006: a typed number is refused when the stock changed since the page was opened", async () => {
    const { actor } = await manager();
    const { variantId } = await whiteL(5);
    await adjustStock(actor, { variantId, change: -1, reason: "DAMAGED_OR_LOST" }); // someone else: now 4
    const stale = await adjustStock(actor, {
      variantId,
      newStock: 3,
      expectedStock: 5,
      reason: "COUNT_CORRECTION",
    });
    expect(stale).toEqual({
      ok: false,
      error: "The stock changed to 4 while you were editing. Check it and save again.",
    });
    expect(await stockOf(variantId)).toBe(4);
  });

  it("FR-INV-006: an unknown variant is refused", async () => {
    const { actor } = await manager();
    expect(await adjustStock(actor, { variantId: "nope", change: 1, reason: "NEW_STOCK" })).toEqual({
      ok: false,
      error: "This variant was not found.",
    });
  });
});

describe("FR-INV-001 adjustments at the same moment", () => {
  it("FR-INV-001: two adjustments at once on stock 1 (each -1) leave 0, one refused", async () => {
    const { actor } = await manager();
    for (let round = 0; round < 5; round++) {
      const { variantId } = await whiteL(1);
      const results = await Promise.all([
        adjustStock(actor, { variantId, change: -1, reason: "DAMAGED_OR_LOST" }),
        adjustStock(actor, { variantId, change: -1, reason: "COUNT_CORRECTION" }),
      ]);
      expect(results.filter((r) => r.ok)).toHaveLength(1);
      expect(results.filter((r) => !r.ok)).toEqual([
        { ok: false, error: "Stock cannot go below 0. There are 0 in stock." },
      ]);
      expect(await stockOf(variantId)).toBe(0);
      expect(await staffMovements(variantId)).toHaveLength(1);
      expect(await testDb().auditLog.count({ where: { entityType: "Variant", entityId: variantId } })).toBe(
        1,
      );
    }
  });

  it("FR-INV-001: two typed numbers at once from the same page: one saved, the other told the stock changed", async () => {
    const { actor } = await manager();
    const { variantId } = await whiteL(5);
    const results = await Promise.all([
      adjustStock(actor, { variantId, newStock: 3, expectedStock: 5, reason: "COUNT_CORRECTION" }),
      adjustStock(actor, { variantId, newStock: 4, expectedStock: 5, reason: "COUNT_CORRECTION" }),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(await staffMovements(variantId)).toHaveLength(1);
  });
});
