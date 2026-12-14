import { createHash } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { createSession, readSession, revokeSession, SESSION_IDLE_MS } from "./session";

const created: string[] = [];
afterAll(() => deleteTestStaff(created));

async function staff(status?: "ACTIVE" | "DISABLED") {
  const s = await createTestStaff({ status, name: "Session Tester" });
  created.push(s.id);
  return s;
}

const MINUTE = 60_000;

describe("FR-ADM-001 sessions", () => {
  it("FR-ADM-001: stores only the SHA-256 hash of the session token", async () => {
    const s = await staff();
    const token = await createSession(s.id);
    const row = await testDb().session.findFirstOrThrow({ where: { staffId: s.id } });
    expect(row.tokenHash).not.toBe(token);
    expect(row.tokenHash).toBe(createHash("sha256").update(token).digest("hex"));
    expect(Buffer.from(token, "base64url")).toHaveLength(32);
  });

  it("FR-ADM-001: a session returns the staff name and role", async () => {
    const s = await staff();
    const token = await createSession(s.id);
    expect(await readSession(token)).toMatchObject({
      staffId: s.id,
      name: "Session Tester",
      role: "STORE_MANAGER",
    });
  });

  it("FR-ADM-001: a session unused for 8 hours is refused; activity within 8 hours keeps it alive", async () => {
    expect(SESSION_IDLE_MS).toBe(8 * 60 * MINUTE);
    const s = await staff();
    const t0 = new Date("2026-12-14T08:00:00Z");
    const token = await createSession(s.id, t0);

    // Used just before 8 hours: still alive, and the idle clock restarts.
    const t1 = new Date(t0.getTime() + SESSION_IDLE_MS - MINUTE);
    expect(await readSession(token, t1)).not.toBeNull();
    // 15 h 58 min after login, but only 7 h 59 min after the last use: still alive.
    const t2 = new Date(t1.getTime() + SESSION_IDLE_MS - MINUTE);
    expect(await readSession(token, t2)).not.toBeNull();
    // 8 hours after the last use: refused, and stays refused.
    const t3 = new Date(t2.getTime() + SESSION_IDLE_MS);
    expect(await readSession(token, t3)).toBeNull();
    expect(await readSession(token, new Date(t3.getTime() + MINUTE))).toBeNull();
  });

  it("FR-ADM-001: logout revokes the session", async () => {
    const s = await staff();
    const token = await createSession(s.id);
    await revokeSession(token);
    expect(await readSession(token)).toBeNull();
    const row = await testDb().session.findFirstOrThrow({ where: { staffId: s.id } });
    expect(row.revokedAt).not.toBeNull();
  });

  it("FR-ADM-001: a session of a staff member who is no longer Active is refused", async () => {
    const s = await staff();
    const token = await createSession(s.id);
    await testDb().staff.update({
      where: { id: s.id },
      data: { status: "DISABLED", disabledAt: new Date() },
    });
    expect(await readSession(token)).toBeNull();
  });

  it("FR-ADM-001: unknown or empty tokens are refused", async () => {
    expect(await readSession("")).toBeNull();
    expect(await readSession("not-a-real-token")).toBeNull();
    await expect(revokeSession("not-a-real-token")).resolves.toBeUndefined();
  });
});
