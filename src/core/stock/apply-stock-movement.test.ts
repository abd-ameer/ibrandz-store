// FR-INV-001, FR-INV-002: the stock service on the real Postgres from docker compose (never mocks).
import { afterAll, describe, expect, it } from "vitest";
import { createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { createTestVariant, deleteTestVariants, type TestVariant } from "../test/variant";
import {
  applyStockMovement,
  InsufficientStockError,
  InvalidStockMovementError,
  type StockMovementInput,
} from "./apply-stock-movement";

const variants: TestVariant[] = [];
const staffIds: string[] = [];
afterAll(async () => {
  await deleteTestVariants(variants);
  await deleteTestStaff(staffIds);
});

async function variant(stock: number) {
  const v = await createTestVariant({ stock });
  variants.push(v);
  return v;
}

const TX = { maxWait: 20_000, timeout: 20_000 };

/** Runs one movement in its own transaction, as a caller would. */
function move(m: StockMovementInput) {
  return testDb().$transaction((tx) => applyStockMovement(tx, m), TX);
}

async function stockOf(variantId: string) {
  return (await testDb().variant.findUniqueOrThrow({ where: { id: variantId } })).stock;
}

/** Movements other than the fixture's INITIAL_IMPORT. */
function movementsOf(variantId: string) {
  return testDb().stockMovement.findMany({
    where: { variantId, NOT: { reason: "INITIAL_IMPORT" } },
    orderBy: { createdAt: "asc" },
  });
}

describe("FR-INV-001 one stock count, never below zero", () => {
  it("FR-INV-001: with stock 1, two concurrent decreases of 1 give exactly one success and stock 0, never -1", async () => {
    for (let round = 0; round < 5; round++) {
      const v = await variant(1);
      const results = await Promise.allSettled([
        move({ variantId: v.id, change: -1, reason: "ORDER_HOLD", staffId: null }),
        move({ variantId: v.id, change: -1, reason: "ORDER_HOLD", staffId: null }),
      ]);
      const ok = results.filter((r) => r.status === "fulfilled");
      const failed = results.filter((r) => r.status === "rejected");
      expect(ok).toHaveLength(1);
      expect(failed).toHaveLength(1);
      expect((failed[0] as PromiseRejectedResult).reason).toBeInstanceOf(InsufficientStockError);
      expect(await stockOf(v.id)).toBe(0);
      const moves = await movementsOf(v.id);
      expect(moves).toHaveLength(1);
      expect(moves[0]).toMatchObject({ change: -1, stockBefore: 1, stockAfter: 0 });
    }
  });

  it("FR-INV-001: many concurrent mixed increases and decreases end at the correct total with one movement each", async () => {
    const v = await variant(50);
    const changes = Array.from({ length: 60 }, (_, i) => (i % 2 === 0 ? -((i % 3) + 1) : (i % 4) + 1));
    const results = await Promise.all(
      changes.map((change) =>
        move({ variantId: v.id, change, reason: change > 0 ? "NEW_STOCK" : "SHOP_SALE", staffId: null }),
      ),
    );
    const total = 50 + changes.reduce((a, b) => a + b, 0);
    expect(await stockOf(v.id)).toBe(total);

    const moves = await movementsOf(v.id);
    expect(moves).toHaveLength(changes.length);
    expect(new Set(results.map((r) => r.movementId)).size).toBe(changes.length);
    for (const m of moves) expect(m.stockAfter).toBe(m.stockBefore + m.change);
    // The changes ran one after another on the locked row, so the movements chain from 50 to the total:
    // every "before" is the start or some other movement's "after", and every "after" is a "before" or the end.
    const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);
    expect(sorted([...moves.map((m) => m.stockBefore), total])).toEqual(
      sorted([50, ...moves.map((m) => m.stockAfter)]),
    );
  });

  it("FR-INV-001: concurrent decreases past the stock never go below 0; only the successes leave movements", async () => {
    const v = await variant(5);
    const results = await Promise.allSettled(
      Array.from({ length: 12 }, () =>
        move({ variantId: v.id, change: -1, reason: "SHOP_SALE", staffId: null }),
      ),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(5);
    for (const r of results.filter((r) => r.status === "rejected")) {
      expect((r as PromiseRejectedResult).reason).toBeInstanceOf(InsufficientStockError);
    }
    expect(await stockOf(v.id)).toBe(0);
    expect(await movementsOf(v.id)).toHaveLength(5);
  });

  it("FR-INV-001: the database refuses a negative stock even outside the service (CHECK constraint)", async () => {
    const v = await variant(0);
    await expect(
      testDb().$executeRaw`UPDATE "Variant" SET "stock" = -1 WHERE "id" = ${v.id}`,
    ).rejects.toThrow();
    expect(await stockOf(v.id)).toBe(0);
  });
});

describe("FR-INV-002 every change is a stock movement", () => {
  it("FR-INV-002: every successful call writes one movement with change, before, after, reason, who and link", async () => {
    const staff = await createTestStaff({ name: "Stock Tester" });
    staffIds.push(staff.id);
    const v = await variant(4);

    const result = await move({
      variantId: v.id,
      change: -2,
      reason: "SHOP_SALE",
      staffId: staff.id,
      shopSaleId: "sale-link-1",
    });
    expect(result).toMatchObject({ stockBefore: 4, stockAfter: 2 });
    await move({ variantId: v.id, change: 3, reason: "HOLD_RELEASED", staffId: null, holdId: "hold-link-1" });
    await move({
      variantId: v.id,
      change: 1,
      reason: "ORDER_CANCELLED",
      staffId: null,
      orderId: "order-link-1",
    });
    await move({
      variantId: v.id,
      change: -1,
      reason: "EXCHANGE_REPLACEMENT",
      staffId: null,
      exchangeId: "ex-1",
    });

    const moves = await movementsOf(v.id);
    expect(moves).toHaveLength(4);
    expect(moves[0]).toMatchObject({
      id: result.movementId,
      change: -2,
      stockBefore: 4,
      stockAfter: 2,
      reason: "SHOP_SALE",
      staffId: staff.id,
      shopSaleId: "sale-link-1",
      orderId: null,
      note: null,
    });
    expect(moves[0].createdAt).toBeInstanceOf(Date);
    expect(moves[1]).toMatchObject({
      change: 3,
      stockBefore: 2,
      stockAfter: 5,
      staffId: null,
      holdId: "hold-link-1",
    });
    expect(moves[2]).toMatchObject({ change: 1, stockBefore: 5, stockAfter: 6, orderId: "order-link-1" });
    expect(moves[3]).toMatchObject({ change: -1, stockBefore: 6, stockAfter: 5, exchangeId: "ex-1" });
    expect(await stockOf(v.id)).toBe(5);
  });

  it("FR-INV-002: a failed call writes no movement and leaves stock unchanged", async () => {
    const v = await variant(2);
    const err = await move({ variantId: v.id, change: -3, reason: "SHOP_SALE", staffId: null }).catch(
      (e) => e,
    );
    expect(err).toBeInstanceOf(InsufficientStockError);
    expect(err).toMatchObject({ variantId: v.id, requested: 3, available: 2 });
    await expect(
      move({ variantId: v.id, change: 1, reason: "SHOP_SALE", staffId: null }),
    ).rejects.toBeInstanceOf(InvalidStockMovementError);
    expect(await stockOf(v.id)).toBe(2);
    expect(await movementsOf(v.id)).toHaveLength(0);
  });

  it("FR-INV-002: a later failure in the caller's transaction rolls back the stock change and its movement", async () => {
    const v = await variant(3);
    await expect(
      testDb().$transaction(async (tx) => {
        await applyStockMovement(tx, { variantId: v.id, change: -1, reason: "SHOP_SALE", staffId: null });
        await applyStockMovement(tx, { variantId: v.id, change: -5, reason: "SHOP_SALE", staffId: null });
      }, TX),
    ).rejects.toBeInstanceOf(InsufficientStockError);
    expect(await stockOf(v.id)).toBe(3);
    expect(await movementsOf(v.id)).toHaveLength(0);
  });

  it("FR-INV-002: reason Other without a note is refused", async () => {
    const v = await variant(5);
    for (const note of [undefined, null, "", "   "]) {
      await expect(
        move({ variantId: v.id, change: -1, reason: "OTHER", staffId: null, note }),
      ).rejects.toBeInstanceOf(InvalidStockMovementError);
    }
    expect(await stockOf(v.id)).toBe(5);
    expect(await movementsOf(v.id)).toHaveLength(0);

    await move({
      variantId: v.id,
      change: -1,
      reason: "OTHER",
      staffId: null,
      note: " Given to photographer ",
    });
    await move({ variantId: v.id, change: 2, reason: "OTHER", staffId: null, note: "Found in back room" });
    const moves = await movementsOf(v.id);
    expect(moves.map((m) => [m.change, m.note])).toEqual([
      [-1, "Given to photographer"],
      [2, "Found in back room"],
    ]);
  });

  it("FR-INV-002: each reason moves stock only in its direction", async () => {
    const v = await variant(10);
    const down = ["SHOP_SALE", "DAMAGED_OR_LOST", "EXCHANGE_REPLACEMENT", "ORDER_HOLD"] as const;
    const up = [
      "SHOP_SALE_UNDONE",
      "NEW_STOCK",
      "RETURNED_TO_STOCK",
      "HOLD_RELEASED",
      "ORDER_CANCELLED",
      "INITIAL_IMPORT",
    ] as const;
    for (const reason of down) {
      await expect(move({ variantId: v.id, change: 1, reason, staffId: null })).rejects.toBeInstanceOf(
        InvalidStockMovementError,
      );
    }
    for (const reason of up) {
      await expect(move({ variantId: v.id, change: -1, reason, staffId: null })).rejects.toBeInstanceOf(
        InvalidStockMovementError,
      );
    }
    expect(await stockOf(v.id)).toBe(10);
    await move({ variantId: v.id, change: -2, reason: "COUNT_CORRECTION", staffId: null });
    await move({ variantId: v.id, change: 1, reason: "COUNT_CORRECTION", staffId: null });
    expect(await stockOf(v.id)).toBe(9);
  });

  it("FR-INV-002: a change of 0 is allowed only for Damaged or lost (FR-INV-009 record)", async () => {
    const v = await variant(3);
    const result = await move({ variantId: v.id, change: 0, reason: "DAMAGED_OR_LOST", staffId: null });
    expect(result).toMatchObject({ stockBefore: 3, stockAfter: 3 });
    for (const reason of ["COUNT_CORRECTION", "OTHER", "NEW_STOCK", "SHOP_SALE"] as const) {
      await expect(
        move({ variantId: v.id, change: 0, reason, staffId: null, note: "x" }),
      ).rejects.toBeInstanceOf(InvalidStockMovementError);
    }
    const moves = await movementsOf(v.id);
    expect(moves).toHaveLength(1);
    expect(moves[0]).toMatchObject({ change: 0, stockBefore: 3, stockAfter: 3, reason: "DAMAGED_OR_LOST" });
  });

  it("FR-INV-002: refuses fractional changes, unknown variants and calls outside a transaction", async () => {
    const v = await variant(3);
    await expect(
      move({ variantId: v.id, change: -0.5, reason: "SHOP_SALE", staffId: null }),
    ).rejects.toBeInstanceOf(InvalidStockMovementError);
    await expect(
      move({ variantId: "no-such-variant", change: 1, reason: "NEW_STOCK", staffId: null }),
    ).rejects.toBeInstanceOf(InvalidStockMovementError);
    await expect(
      applyStockMovement(testDb(), { variantId: v.id, change: 1, reason: "NEW_STOCK", staffId: null }),
    ).rejects.toBeInstanceOf(InvalidStockMovementError);
    expect(await stockOf(v.id)).toBe(3);
    expect(await movementsOf(v.id)).toHaveLength(0);
  });
});
