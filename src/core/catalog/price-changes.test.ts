import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { authorize, ForbiddenError } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { createTestProduct, deleteTestProducts, type TestProduct } from "../test/product";
import { createTestSession, createTestStaff, deleteTestStaff, testDb, testOwner } from "../test/staff";
import { listPriceChangeProducts, listPriceChanges } from "./price-changes";

// Price change history (FR-ADM-010): Owner only (01 §4), on the real Postgres.

const staff: string[] = [];
let owner: SessionStaff;
let manager: SessionStaff;
let shirt: TestProduct;
let chinos: TestProduct;

beforeAll(async () => {
  const found = await testOwner();
  if (!found) throw new Error("The Owner account is not Active");
  if (found.created) staff.push(found.id);
  owner = await authorize(await createTestSession(found.id), "prices.history");
  const { id } = await createTestStaff({ name: "Price Manager" });
  staff.push(id);
  manager = await authorize(await createTestSession(id));

  shirt = await createTestProduct({ price: 2000 });
  chinos = await createTestProduct({ price: 3000 });
  const at = (minutes: number) => new Date(Date.UTC(2026, 10, 1, 10, minutes));
  await testDb().priceChange.createMany({
    data: [
      { productId: shirt.id, oldPrice: 1800, newPrice: 1900, staffId: owner.staffId, createdAt: at(0) },
      { productId: chinos.id, oldPrice: 2900, newPrice: 3000, staffId: manager.staffId, createdAt: at(1) },
      { productId: shirt.id, oldPrice: 1900, newPrice: 2000, staffId: manager.staffId, createdAt: at(2) },
    ],
  });
});

afterAll(async () => {
  await deleteTestProducts();
  await testDb().auditLog.deleteMany({ where: { staffId: manager.staffId } });
  await deleteTestStaff(staff);
});

const ours = (ids: string[]) => (row: { productId: string }) => ids.includes(row.productId);

describe("FR-ADM-010 price change history", () => {
  it("FR-ADM-010: the Owner sees old price, new price, who and when for the whole store, newest first", async () => {
    const rows = (await listPriceChanges(owner)).filter(ours([shirt.id, chinos.id]));
    expect(
      rows.map(({ productName, oldPrice, newPrice, staffName }) => ({
        productName,
        oldPrice,
        newPrice,
        staffName,
      })),
    ).toEqual([
      { productName: shirt.name, oldPrice: 1900, newPrice: 2000, staffName: "Price Manager" },
      { productName: chinos.name, oldPrice: 2900, newPrice: 3000, staffName: "Price Manager" },
      { productName: shirt.name, oldPrice: 1800, newPrice: 1900, staffName: expect.any(String) },
    ]);
    expect(rows[0].createdAt).toEqual(new Date(Date.UTC(2026, 10, 1, 10, 2)));
  });

  it("FR-ADM-010: the Owner sees one product's price changes", async () => {
    const rows = await listPriceChanges(owner, { productId: shirt.id });
    expect(rows.map((r) => [r.oldPrice, r.newPrice])).toEqual([
      [1900, 2000],
      [1800, 1900],
    ]);
    const products = await listPriceChangeProducts(owner);
    expect(products.map((p) => p.id)).toEqual(expect.arrayContaining([shirt.id, chinos.id]));
  });

  it("FR-ADM-010: a Store Manager is refused by the helper with a DENIED audit row", async () => {
    const denied = () =>
      testDb().auditLog.count({
        where: { staffId: manager.staffId, action: "prices.history", outcome: "DENIED" },
      });
    const before = await denied();
    await expect(listPriceChanges(manager)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(listPriceChanges(manager, { productId: shirt.id })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(listPriceChangeProducts(manager)).rejects.toBeInstanceOf(ForbiddenError);
    expect(await denied()).toBe(before + 3);
  });

  it("FR-ADM-010: a Store Manager is refused by requireRole with a DENIED audit row", async () => {
    const token = await createTestSession(manager.staffId);
    await expect(authorize(token, "prices.history")).rejects.toMatchObject({ reason: "WRONG_ROLE" });
    const row = await testDb().auditLog.findFirst({
      where: { staffId: manager.staffId, action: "prices.history", outcome: "DENIED" },
    });
    expect(row).not.toBeNull();
  });
});
