import { afterAll, describe, expect, it } from "vitest";
import { db } from "./db";
import { audit } from "./audit";
import { createTestStaff, deleteTestStaff, testDb } from "./test/staff";

const created: string[] = [];
afterAll(() => deleteTestStaff(created));

describe("FR-ROL-002 audit()", () => {
  it("FR-ROL-002: a transaction that rolls back leaves no AuditLog row", async () => {
    const s = await createTestStaff();
    created.push(s.id);
    await expect(
      db.$transaction(async (tx) => {
        await audit(tx, { staffId: s.id, action: "test.rollback", entityType: "Test", entityId: "x" });
        throw new Error("roll back");
      }),
    ).rejects.toThrow("roll back");
    expect(await testDb().auditLog.count({ where: { staffId: s.id } })).toBe(0);
  });

  it("FR-ROL-002: a transaction that commits leaves exactly one row with who and when", async () => {
    const s = await createTestStaff();
    created.push(s.id);
    const before = new Date();
    await db.$transaction(async (tx) => {
      await audit(tx, {
        staffId: s.id,
        action: "test.commit",
        entityType: "Test",
        entityId: "x",
        before: { price: 1000 },
        after: { price: 1500 },
      });
    });
    const rows = await testDb().auditLog.findMany({ where: { staffId: s.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      staffId: s.id,
      action: "test.commit",
      entityType: "Test",
      entityId: "x",
      outcome: "OK",
      before: { price: 1000 },
      after: { price: 1500 },
    });
    expect(rows[0].createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime() - 1000);
    expect(rows[0].createdAt.getTime()).toBeLessThanOrEqual(Date.now() + 1000);
  });
});
