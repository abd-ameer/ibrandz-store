import "server-only";
import { cookies } from "next/headers";
import { db } from "../db";
import { audit } from "../audit";
import { SESSION_COOKIE } from "./current";
import { PERMISSIONS, roleAllows, type Permission } from "./permissions";
import { readSession, type SessionStaff } from "./session";

// FR-ROL-001: the server-side permission check (docs/tech/architecture.md §3, §4).
// Every admin server action and route handler calls requireRole() as its first line; core helpers that
// need a role check call it again. Hiding a button or page is never the check.

export type ForbiddenReason = "NO_SESSION" | "WRONG_ROLE";

export class ForbiddenError extends Error {
  constructor(
    readonly reason: ForbiddenReason,
    readonly permission?: Permission,
  ) {
    super(reason === "NO_SESSION" ? "Not logged in" : `Not allowed: ${permission}`);
    this.name = "ForbiddenError";
  }
}

/**
 * The check behind requireRole(), given the session token. Refuses (throws ForbiddenError) when there is
 * no token, the session is unknown, expired or revoked, the account is not Active, or the role may not
 * perform `permission` (01 §4 via PERMISSIONS). A logged-in staff member refused for their role gets an
 * AuditLog row with outcome DENIED. Without `permission`, any Active staff member passes (admin home, logout).
 */
export async function authorize(
  token: string | undefined,
  permission?: Permission,
  now?: Date, // tests only; readSession() defaults to the request time
): Promise<SessionStaff> {
  const staff = token ? await readSession(token, now) : null;
  if (!staff) throw new ForbiddenError("NO_SESSION", permission);
  if (permission) await assertRole(staff, permission);
  return staff;
}

/**
 * The role half of authorize(), for a core helper that is given the requireRole() result and checks it
 * again: a role that may not perform `permission` gets a DENIED AuditLog row and a ForbiddenError.
 */
export async function assertRole(staff: SessionStaff, permission: Permission): Promise<void> {
  if (roleAllows(staff.role, permission)) return;
  await audit(db, {
    staffId: staff.staffId,
    action: permission,
    entityType: "Permission",
    outcome: "DENIED",
    after: { role: staff.role, allowed: [...PERMISSIONS[permission]] },
  });
  throw new ForbiddenError("WRONG_ROLE", permission);
}

/** Returns the signed-in staff member of this request, or throws ForbiddenError (see authorize()). */
export async function requireRole(permission?: Permission): Promise<SessionStaff> {
  return authorize((await cookies()).get(SESSION_COOKIE)?.value, permission);
}
