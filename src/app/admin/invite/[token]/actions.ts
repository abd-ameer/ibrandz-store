"use server";

import { redirect } from "next/navigation";
import { acceptInvite, staffLinkMessage } from "@/core/auth/staff-links";
import type { SetPasswordState } from "../../_components/set-password-form";

// FR-ADM-002. No requireRole(): the person has no account yet. The single-use emailed link is the check.
export async function acceptInviteAction(
  _prev: SetPasswordState,
  formData: FormData,
): Promise<SetPasswordState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const result = await acceptInvite(token, password);
  if (result.ok) redirect("/admin/login?password=set");
  if (result.error === "password") return { error: result.message };
  return { linkProblem: staffLinkMessage("INVITE", result.error) };
}
