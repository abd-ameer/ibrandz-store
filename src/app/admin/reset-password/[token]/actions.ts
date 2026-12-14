"use server";

import { redirect } from "next/navigation";
import { resetPassword, staffLinkMessage } from "@/core/auth/staff-links";
import type { SetPasswordState } from "../../_components/set-password-form";

// FR-ADM-001. No requireRole(): the person cannot log in. The single-use emailed link is the check.
export async function resetPasswordAction(
  _prev: SetPasswordState,
  formData: FormData,
): Promise<SetPasswordState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const result = await resetPassword(token, password);
  if (result.ok) redirect("/admin/login?password=set");
  if (result.error === "password") return { error: result.message };
  return { linkProblem: staffLinkMessage("PASSWORD_RESET", result.error) };
}
