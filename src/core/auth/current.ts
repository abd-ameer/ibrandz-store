import "server-only";
import { cookies } from "next/headers";
import { readSession, revokeSession, type SessionStaff } from "./session";

// The admin session cookie (docs/tech/architecture.md §4). Only core auth code reads it:
// customer pages never do. No auth in proxy.ts: every admin action calls requireRole() (FR-ROL-001, P1-02).

export const SESSION_COOKIE = "__Host-ibz_admin";

// `__Host-` requires Secure, Path=/ and no Domain. Browsers accept Secure cookies on http://localhost.
// No Max-Age: the server ends the session after 8 hours idle (FR-ADM-001); the browser drops it on close.
const COOKIE_OPTIONS = { httpOnly: true, secure: true, sameSite: "strict", path: "/" } as const;

/** The staff member of the current request, or null. A valid read counts as activity (8 h idle limit). */
export async function getCurrentStaff(): Promise<SessionStaff | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? readSession(token) : null;
}

/** Sets the session cookie after a successful login. Server actions only. */
export async function setSessionCookie(token: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token, COOKIE_OPTIONS);
}

/** Logout: revokes the current session in the database and clears the cookie. Server actions only. */
export async function endCurrentSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await revokeSession(token);
  store.set(SESSION_COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });
}
