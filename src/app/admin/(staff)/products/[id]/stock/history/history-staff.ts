import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ForbiddenError, requireRole } from "@/core/auth/require-role";
import type { SessionStaff } from "@/core/auth/session";

// Stock history (FR-INV-002). Owner and Store Manager (01 §4): requireRole("stock.history") first.
// listStockMovements() checks again. No session: back to the login page.
export async function historyStaff(): Promise<SessionStaff> {
  await connection(); // per request: reading a session needs the current time
  try {
    return await requireRole("stock.history");
  } catch (err) {
    if (err instanceof ForbiddenError && err.reason === "NO_SESSION") redirect("/admin/login");
    throw err;
  }
}
