import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ForbiddenError, requireRole } from "@/core/auth/require-role";
import type { SessionStaff } from "@/core/auth/session";

// Receive stock (FR-INV-007). Owner and Store Manager: 01 §4 groups Receive with Adjust, so
// requireRole("stock.adjust") first, on the page and every action. The core helpers check again. No session:
// back to the login page.
export async function receiveStaff(): Promise<SessionStaff> {
  await connection(); // per request: reading a session needs the current time
  try {
    return await requireRole("stock.adjust");
  } catch (err) {
    if (err instanceof ForbiddenError && err.reason === "NO_SESSION") redirect("/admin/login");
    throw err;
  }
}
