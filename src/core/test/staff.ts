// Test fixture: staff members with a known password (FR-ADM-001). Used by Vitest and Playwright.
// It makes its own Prisma client so it also runs outside Next (Playwright), where `server-only` would throw.
import { randomBytes } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import type { Role, StaffStatus } from "../generated/prisma/enums";
import { hashPassword } from "../auth/password";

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

/** Removes test staff with their sessions and audit rows. */
export async function deleteTestStaff(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = testDb();
  await db.session.deleteMany({ where: { staffId: { in: ids } } });
  await db.auditLog.deleteMany({ where: { staffId: { in: ids } } });
  await db.staff.deleteMany({ where: { id: { in: ids } } });
}
