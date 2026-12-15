// FR-INV-003, FR-INV-001, FR-INV-002: Record shop sale on the real Postgres from docker compose (never mocks).
import { afterAll, describe, expect, it } from "vitest";
import { ForbiddenError } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { createTestProduct, deleteTestProducts } from "../test/product";
import { createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { applyStockMovement } from "./apply-stock-movement";
import { saveShopSale } from "./shop-sale";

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

async function product(sizes: string[], colours: string[], stock: number) {
  const p = await createTestProduct({ sizes, colours });
  productIds.push(p.id);
  for (const v of p.variants) {
    if (stock > 0) {
      await testDb().$transaction((tx) =>
        applyStockMovement(tx, { variantId: v.id, change: stock, reason: "INITIAL_IMPORT", staffId: null }),
      );
    }
  }
  return p;
}

async function stockOf(variantId: string) {
  return (await testDb().variant.findUniqueOrThrow({ where: { id: variantId } })).stock;
}

function saleMovements(variantIds: string[]) {
  return testDb().stockMovement.findMany({
    where: { variantId: { in: variantIds }, reason: "SHOP_SALE" },
    orderBy: { change: "asc" },
  });
}

describe("FR-INV-003 save a shop sale", () => {
  it("FR-INV-003: Black / M stock 4 twice plus Navy / 32 once: Black / M is 2, Navy / 32 down 1, two SHOP_SALE movements (-2, -1) share one shop sale ID", async () => {
    const actor = await manager();
    const shirt = await product(["M"], ["Black"], 4);
    const chino = await product(["32"], ["Navy"], 6);
    const blackM = shirt.variants[0].id;
    const navy32 = chino.variants[0].id;

    const result = await saveShopSale(actor, [
      { variantId: blackM, quantity: 1 },
      { variantId: navy32, quantity: 1 },
      { variantId: blackM, quantity: 1 },
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(await stockOf(blackM)).toBe(2);
    expect(await stockOf(navy32)).toBe(5);

    const moves = await saleMovements([blackM, navy32]);
    expect(moves.map((m) => [m.variantId, m.change, m.stockBefore, m.stockAfter])).toEqual([
      [blackM, -2, 4, 2],
      [navy32, -1, 6, 5],
    ]);
    expect(new Set(moves.map((m) => m.shopSaleId))).toEqual(new Set([result.shopSaleId]));
    expect(moves.every((m) => m.staffId === actor.staffId)).toBe(true);

    const sale = await testDb().shopSale.findUniqueOrThrow({
      where: { id: result.shopSaleId },
      include: { lines: true },
    });
    expect(sale.staffId).toBe(actor.staffId);
    expect(sale.lines.map((l) => [l.variantId, l.quantity]).sort()).toEqual(
      [
        [blackM, 2],
        [navy32, 1],
      ].sort(),
    );
    expect(result.pieces).toBe(3);

    const audits = await testDb().auditLog.findMany({
      where: { entityType: "ShopSale", entityId: result.shopSaleId },
    });
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ staffId: actor.staffId, action: "stock.shopSale" });
  });

  it("FR-INV-003: a line that no longer fits refuses the whole sale, naming the variant, and saves nothing", async () => {
    const actor = await manager();
    const shirt = await product(["M"], ["Black"], 4);
    const chino = await product(["32"], ["Navy"], 1);
    const blackM = shirt.variants[0].id;
    const navy32 = chino.variants[0].id;

    const result = await saveShopSale(actor, [
      { variantId: blackM, quantity: 2 },
      { variantId: navy32, quantity: 2 },
    ]);
    expect(result).toEqual({
      ok: false,
      error: `${chino.name} Navy / 32 has only 1 in stock now. The sale was not saved: check the list and save again.`,
    });
    expect(await stockOf(blackM)).toBe(4);
    expect(await stockOf(navy32)).toBe(1);
    expect(await saleMovements([blackM, navy32])).toHaveLength(0);
    expect(await testDb().shopSaleLine.count({ where: { variantId: { in: [blackM, navy32] } } })).toBe(0);
  });

  it("FR-INV-003: an empty list, a quantity that is not a whole number above 0, an unknown or switched-off variant are refused", async () => {
    const actor = await manager();
    const shirt = await product(["M", "L"], ["Black"], 3);
    const [blackM, blackL] = shirt.variants.map((v) => v.id);
    await testDb().variant.update({ where: { id: blackL }, data: { enabled: false } });

    expect(await saveShopSale(actor, [])).toEqual({ ok: false, error: "Add at least one item to the sale." });
    for (const quantity of [0, -1, 1.5]) {
      expect(await saveShopSale(actor, [{ variantId: blackM, quantity }])).toEqual({
        ok: false,
        error: "Each quantity must be a whole number of 1 or more.",
      });
    }
    expect(await saveShopSale(actor, [{ variantId: "nope", quantity: 1 }])).toEqual({
      ok: false,
      error: "An item on the list was not found. Search for it again.",
    });
    expect(await saveShopSale(actor, [{ variantId: blackL, quantity: 1 }])).toEqual({
      ok: false,
      error: `${shirt.name} Black / L is switched off.`,
    });
    expect(await stockOf(blackM)).toBe(3);
  });

  it("FR-ROL-001: a role that may not record shop sales is refused before anything is read", async () => {
    const actor = { ...(await manager()), role: "CUSTOMER" as never };
    await expect(saveShopSale(actor, [{ variantId: "x", quantity: 1 }])).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });
});

describe("FR-INV-001 two shop sales of the last piece", () => {
  it("FR-INV-001: two sales of the last piece at once: one saves, the other is refused and nothing of it is saved", async () => {
    const [a, b] = [await manager(), await manager()];
    const shirt = await product(["M"], ["Black"], 1);
    const chino = await product(["32"], ["Navy"], 5);
    const blackM = shirt.variants[0].id;
    const navy32 = chino.variants[0].id;

    // Both read the grid at stock 1 and save at the same moment; B also has a Navy / 32 line.
    const results = await Promise.all([
      saveShopSale(a, [{ variantId: blackM, quantity: 1 }]),
      saveShopSale(b, [
        { variantId: navy32, quantity: 1 },
        { variantId: blackM, quantity: 1 },
      ]),
    ]);
    const saved = results.filter((r) => r.ok);
    const refused = results.filter((r) => !r.ok);
    expect(saved).toHaveLength(1);
    expect(refused).toEqual([
      {
        ok: false,
        error: `${shirt.name} Black / M has only 0 in stock now. The sale was not saved: check the list and save again.`,
      },
    ]);

    expect(await stockOf(blackM)).toBe(0);
    const moves = await saleMovements([blackM, navy32]);
    const savedId = (saved[0] as { shopSaleId: string }).shopSaleId;
    expect(moves.every((m) => m.shopSaleId === savedId)).toBe(true);
    // The refused sale left no ShopSale, no lines and no movements.
    const refusedStaff = results[0].ok ? b : a;
    expect(await testDb().shopSale.count({ where: { staffId: refusedStaff.staffId } })).toBe(0);
    expect(await stockOf(navy32)).toBe(results[0].ok ? 5 : 4);
  });
});
