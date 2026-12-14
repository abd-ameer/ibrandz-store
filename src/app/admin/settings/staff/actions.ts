"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ForbiddenError, requireRole } from "@/core/auth/require-role";
import type { SessionStaff } from "@/core/auth/session";
import { disableStaff, enableStaff, inviteStaff, resendInvite, sendPasswordReset } from "@/core/auth/staff";

// Settings → Staff (FR-ADM-002, FR-ADM-003). Owner only (01 §4): requireRole("staff.manage") first.
// Thin: the rules, audit rows and emails live in src/core/auth/staff.ts.

const PAGE = "/admin/settings/staff";
const REFUSED = "Only the Owner can manage staff.";

/** The Owner of this request, or null for another role. No session: back to the login page. */
async function owner(): Promise<SessionStaff | null> {
  try {
    return await requireRole("staff.manage");
  } catch (err) {
    if (!(err instanceof ForbiddenError)) throw err;
    if (err.reason === "NO_SESSION") redirect("/admin/login");
    return null;
  }
}

export type AddStaffState = {
  errors?: { name?: string; email?: string };
  values?: { name: string; email: string };
  error?: string;
  sentTo?: string;
};

export async function addStaffAction(_prev: AddStaffState, formData: FormData): Promise<AddStaffState> {
  const actor = await owner();
  if (!actor) return { error: REFUSED };
  const values = { name: String(formData.get("name") ?? ""), email: String(formData.get("email") ?? "") };
  const result = await inviteStaff(actor, values);
  if (!result.ok) return { errors: { [result.field]: result.error }, values };
  revalidatePath(PAGE);
  return { sentTo: values.email.trim() };
}

export type RowState = { message?: string; error?: string };

const DONE = {
  resend: "New invite sent. The old link no longer works.",
  disable: "Disabled. They have been logged out everywhere.",
  enable: "Re-enabled.",
  reset: "Password reset link sent.",
} as const;
// FR-ADM-003: re-enabling someone who never set a password sends them a new invite at once.
const REENABLED_WITH_INVITE =
  "Re-enabled. A new invite has been sent; the link works once and expires in 48 hours.";

export async function staffRowAction(_prev: RowState, formData: FormData): Promise<RowState> {
  const actor = await owner();
  if (!actor) return { error: REFUSED };
  const staffId = String(formData.get("staffId") ?? "");
  const intent = String(formData.get("intent") ?? "");
  const run = {
    resend: () => resendInvite(actor, staffId),
    disable: () => disableStaff(actor, staffId),
    enable: () => enableStaff(actor, staffId),
    reset: () => sendPasswordReset(actor, staffId),
  }[intent];
  if (!run) return { error: "Unknown action." };
  const result = await run();
  if (!result.ok) return { error: result.error };
  revalidatePath(PAGE);
  if ("inviteSent" in result && result.inviteSent) return { message: REENABLED_WITH_INVITE };
  return { message: DONE[intent as keyof typeof DONE] };
}
