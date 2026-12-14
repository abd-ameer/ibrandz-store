import "server-only";
import { db } from "../db";
import { verifyDummyPassword, verifyPassword } from "./password";
import { createSession } from "./session";

// Admin login (FR-ADM-001): email and password, 5 wrong in a row locks the account for 5 minutes (DEC-164),
// a right password resets the count. Only Active staff can log in (Invited and Disabled cannot).

export const LOGIN_MAX_FAILURES = 5;
export const LOGIN_LOCK_MS = 5 * 60 * 1000;

export type LoginResult =
  | { ok: true; token: string; staffId: string }
  | { ok: false; error: "invalid" }
  | { ok: false; error: "locked"; lockedUntil: Date };

const INVALID = { ok: false, error: "invalid" } as const;

export async function logIn(input: { email: string; password: string; now?: Date }): Promise<LoginResult> {
  const now = input.now ?? new Date();
  const emailLower = input.email.trim().toLowerCase();
  const found = await db.staff.findUnique({
    where: { emailLower },
    select: { id: true, passwordHash: true },
  });
  if (!found?.passwordHash) {
    await verifyDummyPassword(input.password); // same timing as a wrong password
    return INVALID;
  }
  // The slow hash runs before the row lock, so a burst of attempts does not hold database connections.
  const correct = await verifyPassword(input.password, found.passwordHash);

  // One attempt at a time per account: the count and the lock are read and written under a row lock,
  // so attempts sent at the same moment still lock after exactly 5.
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT 1 FROM "Staff" WHERE "id" = ${found.id} FOR UPDATE`;
    const staff = await tx.staff.findUniqueOrThrow({
      where: { id: found.id },
      select: { status: true, passwordHash: true, failedLoginCount: true, lockedUntil: true },
    });
    if (staff.status !== "ACTIVE") return INVALID;
    if (staff.lockedUntil && staff.lockedUntil > now) {
      return { ok: false, error: "locked", lockedUntil: staff.lockedUntil } as const;
    }

    if (correct && staff.passwordHash === found.passwordHash) {
      await tx.staff.update({ where: { id: found.id }, data: { failedLoginCount: 0, lockedUntil: null } });
      const token = await createSession(found.id, now, tx);
      return { ok: true, token, staffId: found.id } as const;
    }

    const failures = staff.failedLoginCount + 1;
    if (failures >= LOGIN_MAX_FAILURES) {
      // The count starts again from 0 once the lock ends.
      const lockedUntil = new Date(now.getTime() + LOGIN_LOCK_MS);
      await tx.staff.update({ where: { id: found.id }, data: { failedLoginCount: 0, lockedUntil } });
      return { ok: false, error: "locked", lockedUntil } as const;
    }
    await tx.staff.update({ where: { id: found.id }, data: { failedLoginCount: failures } });
    return INVALID;
  });
}

const timeInColombo = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Colombo",
  hour: "numeric",
  minute: "2-digit",
});

/** The message shown on the login form. The lock time is rounded up to the minute, Sri Lanka time. */
export function loginErrorMessage(result: Exclude<LoginResult, { ok: true }>): string {
  if (result.error === "invalid") return "Email or password is wrong.";
  const minute = 60_000;
  const until = new Date(Math.ceil(result.lockedUntil.getTime() / minute) * minute);
  return `Too many wrong attempts. Try again after ${timeInColombo.format(until)}.`;
}
