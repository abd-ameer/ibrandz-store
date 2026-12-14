"use server";

import { redirect } from "next/navigation";
import { endCurrentSession } from "@/core/auth/current";

// FR-ADM-001: log out ends the session on the server and clears the cookie.
export async function logOutAction(): Promise<void> {
  await endCurrentSession();
  redirect("/admin/login");
}
