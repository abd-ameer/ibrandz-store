// FR-ADM-007, FR-INV-012, FR-MKT-005: the low-stock threshold and lists, on the real Postgres (never mocks).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SessionStaff } from "../auth/session";
import type { AlertStatus } from "../generated/prisma/enums";
import { createTestProduct, deleteTestProducts } from "../test/product";
import { createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { applyStockMovement } from "./apply-stock-movement";
import {
  getLowStockThreshold,
  listLowStock,
  listSoldOutWaiting,
  setLowStockThreshold,
  stockLevel,
} from "./low-stock";

const productIds: string[] = [];
const staffIds: string[] = [];
let saved: number;

beforeAll(async () => {
  saved = await getLowStockThreshold();
  await testDb().storeSettings.upsert({
    where: { id: 1 },
    update: { lowStockThreshold: 3 },
    create: { id: 1, lowStockThreshold: 3 },
  });
});
afterAll(async () => {
  await testDb().storeSettings.update({ where: { id: 1 }, data: { lowStockThreshold: saved } });
  await deleteTestProducts(productIds);
  await deleteTestStaff(staffIds);
});

/** A Store Manager, or the same with the Owner role (only one Owner may exist). */
async function actor(role: "OWNER" | "STORE_MANAGER" = "STORE_MANAGER"): Promise<SessionStaff> {
  const s = await createTestStaff();
  staffIds.push(s.id);
  return { sessionId: "test", staffId: s.id, name: s.name, email: s.email, role };
}

/**
 * A product with Black / M, Black / L, White / M, White / L at the given stock, in that order. Published unless
 * asked for a Draft (DEC-196: the lists show Published products only). Set directly: publishing needs photos.
 */
async function product(
  stocks: [number, number, number, number],
  status: "PUBLISHED" | "DRAFT" = "PUBLISHED",
) {
  const p = await createTestProduct({ sizes: ["M", "L"], colours: ["Black", "White"] });
  productIds.push(p.id);
  if (status === "PUBLISHED")
    await testDb().product.update({ where: { id: p.id }, data: { status, publishedAt: new Date() } });
  for (const [i, stock] of stocks.entries()) {
    if (stock > 0)
      await testDb().$transaction((tx) =>
        applyStockMovement(tx, {
          variantId: p.variants[i].id,
          change: stock,
          reason: "INITIAL_IMPORT",
          staffId: null,
        }),
      );
  }
  return p;
}

async function alerts(variantId: string, statuses: AlertStatus[]) {
  await testDb().alert.createMany({
    data: statuses.map((status, i) => ({
      email: `${i}-low-stock@example.com`,
      emailLower: `${i}-low-stock@example.com`,
      variantId,
      status,
    })),
  });
}

describe("FR-ADM-007 low-stock threshold", () => {
  it("FR-ADM-007: with threshold 3, 3 is low stock, 4 is not, 0 is sold out and not low stock", async () => {
    const p = await product([3, 4, 1, 0]);
    const ours = (await listLowStock(await actor())).filter((r) => r.productId === p.id);
    expect(ours.map((r) => [r.label, r.stock])).toEqual([
      ["White / M", 1],
      ["Black / M", 3],
    ]);
    expect(ours[0]).toMatchObject({ productName: p.name, variantId: p.variants[2].id });

    expect(stockLevel({ stock: 3, enabled: true }, 3)).toBe("low");
    expect(stockLevel({ stock: 4, enabled: true }, 3)).toBeNull();
    expect(stockLevel({ stock: 0, enabled: true }, 3)).toBe("soldOut");
  });

  it("FR-ADM-007: a Store Manager changes the threshold to 5; the change is audited", async () => {
    const manager = await actor("STORE_MANAGER");
    const result = await setLowStockThreshold(manager, 5);
    expect(result).toEqual({ ok: true, before: 3, after: 5 });
    expect(await getLowStockThreshold()).toBe(5);
    const row = await testDb().auditLog.findFirstOrThrow({
      where: { staffId: manager.staffId, action: "settings.lowStockThreshold" },
    });
    expect(row).toMatchObject({
      entityType: "StoreSettings",
      before: { lowStockThreshold: 3 },
      after: { lowStockThreshold: 5 },
      outcome: "OK",
    });

    const p = await product([5, 6, 0, 0]);
    const ours = (await listLowStock(manager)).filter((r) => r.productId === p.id);
    expect(ours.map((r) => r.label)).toEqual(["Black / M"]);

    // The Owner may change it too; refused when not a whole number 0 or more, nothing saved.
    const owner = await actor("OWNER");
    for (const bad of [-1, 2.5, Number.NaN])
      expect(await setLowStockThreshold(owner, bad)).toEqual({
        ok: false,
        error: "Enter a whole number, 0 or more.",
      });
    expect(await setLowStockThreshold(owner, 3)).toEqual({ ok: true, before: 5, after: 3 });
    expect(await getLowStockThreshold()).toBe(3);
  });
});

describe("FR-MKT-005 sold out with customers waiting", () => {
  it("FR-MKT-005: a sold-out variant with 4 active alerts is listed as 4 waiting; one with none is not", async () => {
    const p = await product([0, 0, 2, 0]);
    const [blackM, blackL, whiteM, whiteL] = p.variants;
    await alerts(whiteL.id, ["ACTIVE", "ACTIVE", "ACTIVE", "ACTIVE", "SENT", "EXPIRED", "STOPPED"]);
    await alerts(blackL.id, ["SENT", "STOPPED"]);
    await alerts(whiteM.id, ["ACTIVE"]); // in stock: not sold out
    for (const role of ["STORE_MANAGER", "OWNER"] as const) {
      const list = await listSoldOutWaiting(await actor(role));
      const ours = list.filter((r) => r.productId === p.id);
      expect(ours).toEqual([
        { variantId: whiteL.id, productId: p.id, productName: p.name, label: "White / L", waiting: 4 },
      ]);
      expect(ours.some((r) => r.variantId === blackM.id)).toBe(false);
      expect(JSON.stringify(list)).not.toContain("@");
    }
  });
});

describe("FR-INV-012 switched-off variants", () => {
  it("FR-INV-012: a switched-off variant is never listed, as low stock or sold out with customers waiting", async () => {
    const p = await product([1, 0, 0, 0]);
    const [blackM, blackL] = p.variants;
    await alerts(blackL.id, ["ACTIVE", "DUE"]);
    await testDb().variant.updateMany({
      where: { id: { in: [blackM.id, blackL.id] } },
      data: { enabled: false },
    });
    const manager = await actor();
    expect((await listLowStock(manager)).some((r) => r.productId === p.id)).toBe(false);
    expect((await listSoldOutWaiting(manager)).some((r) => r.productId === p.id)).toBe(false);
    expect(stockLevel({ stock: 1, enabled: false }, 3)).toBeNull();
    expect(stockLevel({ stock: 0, enabled: false }, 3)).toBeNull();

    await testDb().variant.update({ where: { id: blackL.id }, data: { enabled: true } });
    const back = (await listSoldOutWaiting(manager)).filter((r) => r.productId === p.id);
    expect(back.map((r) => [r.label, r.waiting])).toEqual([["Black / L", 2]]);
  });
});

describe("DEC-196 Draft products", () => {
  it("DEC-196 FR-ADM-007: a Draft product's low-stock variant is not listed as low stock", async () => {
    const draft = await product([1, 2, 0, 0], "DRAFT");
    const published = await product([1, 0, 0, 0]);
    const list = await listLowStock(await actor());
    expect(list.some((r) => r.productId === draft.id)).toBe(false);
    expect(list.some((r) => r.variantId === published.variants[0].id)).toBe(true);
  });

  it("DEC-196 FR-MKT-005: a Draft product's sold-out variant with waiting alerts is not listed", async () => {
    const draft = await product([0, 0, 0, 0], "DRAFT");
    const published = await product([0, 0, 0, 0]);
    await alerts(draft.variants[0].id, ["ACTIVE", "ACTIVE"]);
    await alerts(published.variants[0].id, ["ACTIVE", "ACTIVE"]);
    const list = await listSoldOutWaiting(await actor());
    expect(list.some((r) => r.productId === draft.id)).toBe(false);
    expect(list.find((r) => r.variantId === published.variants[0].id)?.waiting).toBe(2);
  });
});
