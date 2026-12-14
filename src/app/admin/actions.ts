"use server";

import { redirect } from "next/navigation";
import { endCurrentSession } from "@/core/auth/current";
import { ForbiddenError, requireRole } from "@/core/auth/require-role";

// FR-ADM-001: log out ends the session on the server and clears the cookie.
// FR-ROL-001: requireRole() first. A refused (stale) session still has its cookie cleared.
export async function logOutAction(): Promise<void> {
  try {
    await requireRole();
  } catch (err) {
    if (!(err instanceof ForbiddenError)) throw err;
  }
  await endCurrentSession();
  redirect("/admin/login");
}
