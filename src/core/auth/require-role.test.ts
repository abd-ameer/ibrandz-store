import { afterAll, describe, expect, it } from "vitest";
import { createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { authorize, ForbiddenError } from "./require-role";
import { createSession, revokeSession } from "./session";

const created: string[] = [];
afterAll(() => deleteTestStaff(created));

async function staffWithSession(opts: Parameters<typeof createTestStaff>[0] = {}) {
  const s = await createTestStaff(opts);
  created.push(s.id);
  return { ...s, token: await createSession(s.id) };
}

function deniedRows(staffId: string) {
  return testDb().auditLog.findMany({ where: { staffId, outcome: "DENIED" } });
}

async function expectRefused(promise: Promise<unknown>, reason: "NO_SESSION" | "WRONG_ROLE") {
  const err = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(ForbiddenError);
  expect((err as ForbiddenError).reason).toBe(reason);
}

describe("FR-ROL-001 requireRole()", () => {
  it("FR-ROL-001: a Store Manager calling the void-credit-code check directly is refused and logged as DENIED", async () => {
    const sm = await staffWithSession();
    await expectRefused(authorize(sm.token, "credit.void"), "WRONG_ROLE");
    const rows = await deniedRows(sm.id);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ action: "credit.void", entityType: "Permission", outcome: "DENIED" });
  });

  it("FR-ROL-001: no session is refused", async () => {
    await expectRefused(authorize(undefined, "credit.issue"), "NO_SESSION");
    await expectRefused(authorize("", "credit.issue"), "NO_SESSION");
    await expectRefused(authorize("not-a-real-token"), "NO_SESSION");
  });

  it("FR-ROL-001: a revoked session is refused", async () => {
    const sm = await staffWithSession();
    await revokeSession(sm.token);
    await expectRefused(authorize(sm.token, "credit.issue"), "NO_SESSION");
    await expectRefused(authorize(sm.token), "NO_SESSION");
  });

  it("FR-ROL-001: an expired session is refused", async () => {
    const sm = await staffWithSession();
    const later = new Date(Date.now() + 8 * 60 * 60 * 1000 + 60_000);
    await expectRefused(authorize(sm.token, "credit.issue", later), "NO_SESSION");
  });

  it("FR-ROL-001: a disabled account is refused, even with a session started before it was disabled", async () => {
    const sm = await staffWithSession();
    await testDb().staff.update({ where: { id: sm.id }, data: { status: "DISABLED", disabledAt: new Date() } });
    await expectRefused(authorize(sm.token, "credit.issue"), "NO_SESSION");
    await expectRefused(authorize(sm.token), "NO_SESSION");
  });

  it("FR-ROL-001: a Store Manager is allowed a shared action and the admin home, with nothing logged", async () => {
    const sm = await staffWithSession();
    await expect(authorize(sm.token, "credit.issue")).resolves.toMatchObject({ staffId: sm.id });
    await expect(authorize(sm.token)).resolves.toMatchObject({ staffId: sm.id, role: "STORE_MANAGER" });
    expect(await deniedRows(sm.id)).toHaveLength(0);
  });

  it("FR-ROL-001: the Owner is allowed to void a credit code", async (ctx) => {
    // Only one Owner may exist (FR-ADM-004): use the existing one if Active, else create one for the test.
    const existing = await testDb().staff.findFirst({ where: { role: "OWNER" } });
    if (existing && existing.status !== "ACTIVE") ctx.skip();
    let ownerId = existing?.id;
    if (!ownerId) {
      const owner = await createTestStaff({ role: "OWNER" });
      created.push(owner.id);
      ownerId = owner.id;
    }
    const token = await createSession(ownerId);
    try {
      await expect(authorize(token, "credit.void")).resolves.toMatchObject({ staffId: ownerId, role: "OWNER" });
    } finally {
      await revokeSession(token);
    }
  });
});
