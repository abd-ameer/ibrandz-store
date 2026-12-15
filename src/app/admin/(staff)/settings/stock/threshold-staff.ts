import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ForbiddenError, requireRole } from "@/core/auth/require-role";
import type { SessionStaff } from "@/core/auth/session";

// Change the low-stock threshold (FR-ADM-007). Owner and Store Manager (01 §4): requireRole("stock.lowThreshold")
// first, on the page and the action. The core helper checks again. No session: back to the login page.
export async function thresholdStaff(): Promise<SessionStaff> {
  await connection(); // per request: reading a session needs the current time
  try {
    return await requireRole("stock.lowThreshold");
  } catch (err) {
    if (err instanceof ForbiddenError && err.reason === "NO_SESSION") redirect("/admin/login");
    throw err;
  }
}
