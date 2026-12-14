import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ForbiddenError, requireRole } from "@/core/auth/require-role";
import type { SessionStaff } from "@/core/auth/session";

// Products (FR-CAT-004). Owner and Store Manager (01 §4): requireRole("products.manage") first.
// The pages and actions of this folder use it. No session: back to the login page.
export async function staffMember(): Promise<SessionStaff> {
  await connection(); // per request: reading a session needs the current time
  try {
    return await requireRole("products.manage");
  } catch (err) {
    if (err instanceof ForbiddenError) redirect("/admin/login");
    throw err;
  }
}
