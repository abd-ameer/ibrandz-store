import { afterAll, describe, expect, it } from "vitest";
import { createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { LOGIN_LOCK_MS, LOGIN_MAX_FAILURES, logIn, loginErrorMessage, type LoginResult } from "./login";
import { readSession } from "./session";

const created: string[] = [];
afterAll(() => deleteTestStaff(created));

async function staff(status?: "ACTIVE" | "DISABLED" | "INVITED") {
  const s = await createTestStaff({ status });
  created.push(s.id);
  return s;
}

const at = (base: Date, ms: number) => new Date(base.getTime() + ms);
const MINUTE = 60_000;
const GENERIC = "Email or password is wrong.";

function message(result: LoginResult): string {
  if (result.ok) throw new Error("expected the login to be refused");
  return loginErrorMessage(result);
}

async function state(id: string) {
  return testDb().staff.findUniqueOrThrow({
    where: { id },
    select: { failedLoginCount: true, lockedUntil: true },
  });
}

describe("FR-ADM-001 login", () => {
  it("FR-ADM-001: the right email and password log in and start a session", async () => {
    const s = await staff();
    const result = await logIn({ email: `  ${s.email.toUpperCase()} `, password: s.password });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(await readSession(result.token)).toMatchObject({ staffId: s.id });
  });

  it("FR-ADM-001: unknown email and wrong password get the same generic message", async () => {
    const s = await staff();
    const unknown = await logIn({ email: "nobody-here@example.com", password: "whatever-123" });
    const wrong = await logIn({ email: s.email, password: "wrong-password" });
    expect(unknown).toEqual({ ok: false, error: "invalid" });
    expect(wrong).toEqual({ ok: false, error: "invalid" });
    expect(message(unknown)).toBe(GENERIC);
    expect(message(wrong)).toBe(GENERIC);
  });

  it("FR-ADM-001: after 5 wrong attempts, the 6th within 15 minutes is refused even with the right password, and the message says when to try again", async () => {
    expect(LOGIN_MAX_FAILURES).toBe(5);
    expect(LOGIN_LOCK_MS).toBe(15 * MINUTE);
    const s = await staff();
    const t0 = new Date("2026-12-14T08:30:00Z"); // 2:00 PM in Colombo; the lock ends at 2:15:04 PM, shown rounded up

    for (let i = 0; i < 4; i++) {
      expect(await logIn({ email: s.email, password: "wrong-password", now: at(t0, i * 1000) })).toEqual({
        ok: false,
        error: "invalid",
      });
    }
    const fifth = await logIn({ email: s.email, password: "wrong-password", now: at(t0, 4000) });
    expect(fifth).toMatchObject({ ok: false, error: "locked" });

    const sixth = await logIn({ email: s.email, password: s.password, now: at(t0, 14 * MINUTE) });
    expect(sixth).toEqual({ ok: false, error: "locked", lockedUntil: at(t0, 4000 + 15 * MINUTE) });
    expect(message(sixth)).toBe("Too many wrong attempts. Try again after 2:16 PM.");
  });

  it("FR-ADM-001: after 15 minutes the right password works and the count resets", async () => {
    const s = await staff();
    const t0 = new Date("2026-12-14T08:30:00Z");
    for (let i = 0; i < 5; i++) await logIn({ email: s.email, password: "wrong-password", now: t0 });
    expect((await state(s.id)).lockedUntil).toEqual(at(t0, 15 * MINUTE));

    const after = await logIn({ email: s.email, password: s.password, now: at(t0, 15 * MINUTE) });
    expect(after.ok).toBe(true);
    expect(await state(s.id)).toEqual({ failedLoginCount: 0, lockedUntil: null });

    // A fresh count: 4 more wrong attempts do not lock.
    for (let i = 0; i < 4; i++) {
      expect(
        await logIn({ email: s.email, password: "wrong-password", now: at(t0, 16 * MINUTE) }),
      ).toMatchObject({
        error: "invalid",
      });
    }
    expect((await state(s.id)).lockedUntil).toBeNull();
  });

  it("FR-ADM-001: a right password before the 5th wrong one resets the count (5 wrong in a row)", async () => {
    const s = await staff();
    for (let i = 0; i < 4; i++) await logIn({ email: s.email, password: "wrong-password" });
    expect((await logIn({ email: s.email, password: s.password })).ok).toBe(true);
    for (let i = 0; i < 4; i++) await logIn({ email: s.email, password: "wrong-password" });
    expect(await state(s.id)).toEqual({ failedLoginCount: 4, lockedUntil: null });
  });

  it("FR-ADM-001: wrong attempts sent at the same moment still lock after 5 (real Postgres)", async () => {
    const s = await staff();
    const results = await Promise.all(
      Array.from({ length: 8 }, () => logIn({ email: s.email, password: "wrong-password" })),
    );
    expect(results.filter((r) => !r.ok && r.error === "invalid")).toHaveLength(4);
    expect(results.filter((r) => !r.ok && r.error === "locked")).toHaveLength(4);
    expect((await state(s.id)).lockedUntil).not.toBeNull();
    expect(await logIn({ email: s.email, password: s.password })).toMatchObject({ error: "locked" });
  });

  it("FR-ADM-001: a Disabled or Invited account cannot log in, even with the right password", async () => {
    for (const status of ["DISABLED", "INVITED"] as const) {
      const s = await staff(status);
      const result = await logIn({ email: s.email, password: s.password });
      expect(result).toEqual({ ok: false, error: "invalid" });
      expect(await testDb().session.count({ where: { staffId: s.id } })).toBe(0);
    }
  });
});
