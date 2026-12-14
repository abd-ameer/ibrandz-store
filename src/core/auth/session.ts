import "server-only";
import { db } from "../db";
import type { Prisma } from "../generated/prisma/client";
import type { Role } from "../generated/prisma/enums";
import { hashToken, newToken } from "./tokens";

// Admin sessions (FR-ADM-001, docs/tech/architecture.md §4). The cookie holds a random token;
// the database stores only its SHA-256 hash. A session ends after 8 hours with no activity.

export const SESSION_IDLE_MS = 8 * 60 * 60 * 1000;

export type SessionStaff = { sessionId: string; staffId: string; name: string; email: string; role: Role };

/** Starts a session for a staff member. Returns the token for the cookie (never stored). */
export async function createSession(
  staffId: string,
  now: Date = new Date(),
  tx: Prisma.TransactionClient = db,
): Promise<string> {
  const { token, hash } = newToken();
  await tx.session.create({ data: { staffId, tokenHash: hash, createdAt: now, lastSeenAt: now } });
  return token;
}

/**
 * Returns the signed-in staff member, or null when the token is unknown, revoked, idle for 8 hours,
 * or the staff member is no longer Active. A valid read counts as activity: it refreshes `lastSeenAt`
 * in the same conditional update that checks the idle limit, so an expired session can never be revived.
 */
export async function readSession(token: string, now: Date = new Date()): Promise<SessionStaff | null> {
  if (!token) return null;
  const tokenHash = hashToken(token);
  const refreshed = await db.session.updateMany({
    where: {
      tokenHash,
      revokedAt: null,
      lastSeenAt: { gt: new Date(now.getTime() - SESSION_IDLE_MS) },
      staff: { status: "ACTIVE" },
    },
    data: { lastSeenAt: now },
  });
  if (refreshed.count === 0) return null;
  const session = await db.session.findUnique({
    where: { tokenHash },
    select: { id: true, staff: { select: { id: true, name: true, email: true, role: true } } },
  });
  if (!session) return null;
  const { staff } = session;
  return { sessionId: session.id, staffId: staff.id, name: staff.name, email: staff.email, role: staff.role };
}

/** Ends a session (logout). Unknown or already revoked tokens are ignored. */
export async function revokeSession(token: string, now: Date = new Date()): Promise<void> {
  if (!token) return;
  await db.session.updateMany({
    where: { tokenHash: hashToken(token), revokedAt: null },
    data: { revokedAt: now },
  });
}
