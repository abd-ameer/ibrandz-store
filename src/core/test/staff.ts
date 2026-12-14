// Test fixture: staff members with a known password (FR-ADM-001). Used by Vitest and Playwright.
// It makes its own Prisma client so it also runs outside Next (Playwright), where `server-only` would throw.
import { randomBytes } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import type { Role, StaffStatus } from "../generated/prisma/enums";
import { hashPassword } from "../auth/password";
import { newToken } from "../auth/tokens";

export const TEST_PASSWORD = "correct-horse-42";

let client: PrismaClient | undefined;

/** A Prisma client for test set-up and checks. Reads DATABASE_URL from the environment. */
export function testDb(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set (copy .env.example to .env.local)");
  client ??= new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  return client;
}

export type TestStaff = { id: string; name: string; email: string; password: string; role: Role };

/**
 * Creates a staff member with a unique email. Defaults: Active Store Manager with TEST_PASSWORD.
 * The Owner role is unique in the database (FR-ADM-004), so tests normally use STORE_MANAGER.
 */
export async function createTestStaff(
  opts: { role?: Role; status?: StaffStatus; password?: string; name?: string } = {},
): Promise<TestStaff> {
  const password = opts.password ?? TEST_PASSWORD;
  const email = `test-${randomBytes(6).toString("hex")}@example.com`;
  const role = opts.role ?? "STORE_MANAGER";
  const status = opts.status ?? "ACTIVE";
  const staff = await testDb().staff.create({
    data: {
      name: opts.name ?? "Test Staff",
      email,
      emailLower: email,
      role,
      status,
      // Every status gets a hash, so tests prove the status check itself refuses Invited and Disabled accounts.
      passwordHash: await hashPassword(password),
      disabledAt: status === "DISABLED" ? new Date() : null,
    },
  });
  return { id: staff.id, name: staff.name, email, password, role };
}

/**
 * Removes test staff with their sessions, invite and reset tokens, emails, and audit rows
 * (rows they wrote and rows about them, such as the Owner's "staff.invite").
 */
export async function deleteTestStaff(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = testDb();
  const emails = (await db.staff.findMany({ where: { id: { in: ids } }, select: { email: true } })).map(
    (s) => s.email,
  );
  await db.emailMessage.deleteMany({ where: { to: { in: emails } } });
  await db.session.deleteMany({ where: { staffId: { in: ids } } });
  await db.staffToken.deleteMany({ where: { staffId: { in: ids } } });
  await db.auditLog.deleteMany({
    where: { OR: [{ staffId: { in: ids } }, { entityType: "Staff", entityId: { in: ids } }] },
  });
  await db.staff.deleteMany({ where: { id: { in: ids } } });
}

/**
 * The Owner for a test (only one may exist, FR-ADM-004): the existing one if Active, else a new test Owner.
 * Returns null when the existing Owner is not Active (the test should skip). Delete it only if `created`.
 */
export async function testOwner(): Promise<{ id: string; created: boolean } | null> {
  const existing = await testDb().staff.findFirst({ where: { role: "OWNER" } });
  if (existing) return existing.status === "ACTIVE" ? { id: existing.id, created: false } : null;
  try {
    return { id: (await createTestStaff({ role: "OWNER", name: "Test Owner" })).id, created: true };
  } catch {
    // Another test file made one at the same moment: use theirs.
    const other = await testDb().staff.findFirst({ where: { role: "OWNER", status: "ACTIVE" } });
    return other ? { id: other.id, created: false } : null;
  }
}

/** Starts a session for a staff member and returns the cookie value (for Playwright's addCookies). */
export async function createTestSession(staffId: string): Promise<string> {
  const { token, hash } = newToken();
  await testDb().session.create({ data: { staffId, tokenHash: hash } });
  return token;
}
