import type { Metadata } from "next";
import { connection } from "next/server";
import { checkStaffLink, staffLinkMessage } from "@/core/auth/staff-links";
import { LinkProblem, SetPasswordForm } from "../../_components/set-password-form";
import { resetPasswordAction } from "./actions";

// Depends on the link's state at request time, so navigation here is never instant.
export const instant = false;

export const metadata: Metadata = { title: "Choose a new password" };

// FR-ADM-001: the reset link works once and expires after 1 hour.
export default async function ResetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  await connection(); // per request: checking a link needs the current time
  const link = await checkStaffLink("PASSWORD_RESET", token);
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-8 px-gutter py-16">
      <p className="text-[18px] font-bold uppercase tracking-logo">I-BRANDZ</p>
      <h1 className="text-title font-medium">Choose a new password</h1>
      {link.ok ? (
        <SetPasswordForm action={resetPasswordAction} token={token} submitLabel="Save password" />
      ) : (
        <LinkProblem message={staffLinkMessage("PASSWORD_RESET", link.reason)} />
      )}
    </main>
  );
}
