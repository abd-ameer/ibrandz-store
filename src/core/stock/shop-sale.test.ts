// FR-INV-003, FR-INV-001, FR-INV-002: Record shop sale on the real Postgres from docker compose (never mocks).
import { afterAll, describe, expect, it } from "vitest";
import { ForbiddenError } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { createTestProduct, deleteTestProducts } from "../test/product";
import { createTestStaff, deleteTestStaff, testDb, testOwner } from "../test/staff";
import { applyStockMovement } from "./apply-stock-movement";
import { listRecentShopSales, saveShopSale, undoShopSale, type ShopSaleLineInput } from "./shop-sale";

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

// ── Undo within 10 minutes (FR-INV-003, DEC-188) ──

/** The one Owner (FR-ADM-004): deleted afterwards only if made here. */
async function owner(): Promise<SessionStaff> {
  const found = await testOwner();
  if (!found) throw new Error("The Owner account is not Active");
  if (found.created) staffIds.push(found.id);
  const staff = await testDb().staff.findUniqueOrThrow({ where: { id: found.id } });
  return { sessionId: "test", staffId: staff.id, name: staff.name, email: staff.email, role: "OWNER" };
}

/** Moves the sale's save time back, as if it was saved `minutes` ago. */
async function savedAgo(shopSaleId: string, minutes: number) {
  await testDb().shopSale.update({
    where: { id: shopSaleId },
    data: { createdAt: new Date(Date.now() - minutes * 60_000) },
  });
}

async function savedSale(actor: SessionStaff, lines: ShopSaleLineInput[]) {
  const result = await saveShopSale(actor, lines);
  if (!result.ok) throw new Error(result.error);
  return result.shopSaleId;
}

function undoMovements(variantIds: string[]) {
  return testDb().stockMovement.findMany({
    where: { variantId: { in: variantIds }, reason: "SHOP_SALE_UNDONE" },
    orderBy: { change: "desc" },
  });
}

describe("FR-INV-003 undo a shop sale within 10 minutes", () => {
  it("FR-INV-003: saved 3 minutes ago, the saver taps Undo: both variants return to their earlier stock with SHOP_SALE_UNDONE movements", async () => {
    const actor = await manager();
    const shirt = await product(["M"], ["Black"], 4);
    const chino = await product(["32"], ["Navy"], 6);
    const blackM = shirt.variants[0].id;
    const navy32 = chino.variants[0].id;
    const saleId = await savedSale(actor, [
      { variantId: blackM, quantity: 2 },
      { variantId: navy32, quantity: 1 },
    ]);
    await savedAgo(saleId, 3);

    expect(await undoShopSale(actor, saleId)).toEqual({ ok: true, pieces: 3, returned: 0 });
    expect(await stockOf(blackM)).toBe(4);
    expect(await stockOf(navy32)).toBe(6);

    const moves = await undoMovements([blackM, navy32]);
    expect(moves.map((m) => [m.variantId, m.change, m.stockBefore, m.stockAfter])).toEqual([
      [blackM, 2, 2, 4],
      [navy32, 1, 5, 6],
    ]);
    expect(moves.every((m) => m.shopSaleId === saleId && m.staffId === actor.staffId)).toBe(true);

    const sale = await testDb().shopSale.findUniqueOrThrow({ where: { id: saleId } });
    expect(sale.undoneAt).toBeInstanceOf(Date);
    expect(sale.undoneById).toBe(actor.staffId);
    const audits = await testDb().auditLog.findMany({
      where: { entityType: "ShopSale", entityId: saleId, action: "stock.shopSale.undo" },
    });
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ staffId: actor.staffId, outcome: "OK" });

    // Undone once: a second Undo changes nothing.
    expect(await undoShopSale(actor, saleId)).toEqual({ ok: false, error: "This sale was already undone." });
    expect(await stockOf(blackM)).toBe(4);
  });

  it("FR-INV-003: after 10 minutes Undo is refused and stock does not change", async () => {
    const actor = await manager();
    const shirt = await product(["M"], ["Black"], 4);
    const blackM = shirt.variants[0].id;
    const saleId = await savedSale(actor, [{ variantId: blackM, quantity: 1 }]);
    await savedAgo(saleId, 10);

    expect(await undoShopSale(actor, saleId)).toEqual({
      ok: false,
      error: "Undo is only possible for 10 minutes after saving. Correct the stock with Adjust stock.",
    });
    expect(await stockOf(blackM)).toBe(3);
    expect(await undoMovements([blackM])).toHaveLength(0);
    expect((await testDb().shopSale.findUniqueOrThrow({ where: { id: saleId } })).undoneAt).toBeNull();
  });

  it("FR-INV-003 (DEC-188): the saver saved sale A then sale B within 10 minutes and can still undo sale A", async () => {
    const actor = await manager();
    const shirt = await product(["M"], ["Black"], 5);
    const blackM = shirt.variants[0].id;
    const saleA = await savedSale(actor, [{ variantId: blackM, quantity: 2 }]);
    await savedAgo(saleA, 4);
    const saleB = await savedSale(actor, [{ variantId: blackM, quantity: 1 }]);
    expect(await stockOf(blackM)).toBe(2);

    expect(await undoShopSale(actor, saleA)).toEqual({ ok: true, pieces: 2, returned: 0 });
    expect(await stockOf(blackM)).toBe(4);
    expect((await testDb().shopSale.findUniqueOrThrow({ where: { id: saleB } })).undoneAt).toBeNull();
  });

  it("FR-INV-003: another Store Manager is refused (DENIED audit row); the Owner may undo it", async () => {
    const saver = await manager();
    const other = await manager();
    const boss = await owner();
    const shirt = await product(["M"], ["Black"], 4);
    const blackM = shirt.variants[0].id;
    const saleId = await savedSale(saver, [{ variantId: blackM, quantity: 1 }]);

    await expect(undoShopSale(other, saleId)).rejects.toBeInstanceOf(ForbiddenError);
    expect(await stockOf(blackM)).toBe(3);
    const denied = await testDb().auditLog.findMany({
      where: { staffId: other.staffId, outcome: "DENIED" },
    });
    expect(denied).toHaveLength(1);
    expect(denied[0]).toMatchObject({
      action: "stock.shopSale.undo",
      entityType: "ShopSale",
      entityId: saleId,
    });

    expect(await undoShopSale(boss, saleId)).toEqual({ ok: true, pieces: 1, returned: 0 });
    expect(await stockOf(blackM)).toBe(4);
    const sale = await testDb().shopSale.findUniqueOrThrow({ where: { id: saleId } });
    expect(sale.undoneById).toBe(boss.staffId);
  });

  it("FR-INV-003: two Undos at once put the stock back once", async () => {
    const actor = await manager();
    const boss = await owner();
    const shirt = await product(["M"], ["Black"], 4);
    const chino = await product(["32"], ["Navy"], 3);
    const blackM = shirt.variants[0].id;
    const navy32 = chino.variants[0].id;
    const saleId = await savedSale(actor, [
      { variantId: blackM, quantity: 2 },
      { variantId: navy32, quantity: 1 },
    ]);

    const results = await Promise.all([undoShopSale(actor, saleId), undoShopSale(boss, saleId)]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok)).toEqual([{ ok: false, error: "This sale was already undone." }]);
    expect(await stockOf(blackM)).toBe(4);
    expect(await stockOf(navy32)).toBe(3);
    expect(await undoMovements([blackM, navy32])).toHaveLength(2);
  });

  it("FR-INV-003: an unknown sale is refused; a role that may not record shop sales is refused", async () => {
    const actor = await manager();
    expect(await undoShopSale(actor, "nope")).toEqual({ ok: false, error: "This sale was not found." });
    await expect(undoShopSale({ ...actor, role: "CUSTOMER" as never }, "nope")).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });
});

describe("FR-INV-003 Last 10 minutes list", () => {
  it("FR-INV-003 (DEC-188): a Store Manager sees only their own sales of the last 10 minutes not undone; the Owner sees everyone's", async () => {
    const a = await manager();
    const b = await manager();
    const boss = await owner();
    const shirt = await product(["M", "L"], ["Black"], 6);
    const [blackM, blackL] = shirt.variants.map((v) => v.id);
    const recentA = await savedSale(a, [
      { variantId: blackM, quantity: 2 },
      { variantId: blackL, quantity: 1 },
    ]);
    const oldA = await savedSale(a, [{ variantId: blackM, quantity: 1 }]);
    await savedAgo(oldA, 11);
    const undoneA = await savedSale(a, [{ variantId: blackL, quantity: 1 }]);
    await undoShopSale(a, undoneA);
    const recentB = await savedSale(b, [{ variantId: blackL, quantity: 1 }]);

    const forA = await listRecentShopSales(a);
    expect(forA.map((s) => s.id)).toEqual([recentA]);
    expect(forA[0]).toMatchObject({ savedBy: a.name, pieces: 3 });
    expect(forA[0].lines).toEqual(
      expect.arrayContaining([
        { name: `${shirt.name} Black / M`, quantity: 2 },
        { name: `${shirt.name} Black / L`, quantity: 1 },
      ]),
    );
    expect(forA[0].lines).toHaveLength(2);
    expect(forA[0].undoUntil.getTime() - forA[0].createdAt.getTime()).toBe(10 * 60_000);

    const forBoss = (await listRecentShopSales(boss)).map((s) => s.id);
    expect(forBoss).toEqual(expect.arrayContaining([recentA, recentB]));
    expect(forBoss).not.toContain(oldA);
    expect(forBoss).not.toContain(undoneA);
    // Newest first.
    expect(forBoss.indexOf(recentB)).toBeLessThan(forBoss.indexOf(recentA));
  });
});
