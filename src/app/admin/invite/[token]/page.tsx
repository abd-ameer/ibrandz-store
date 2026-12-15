import type { Metadata } from "next";
import { connection } from "next/server";
import { checkStaffLink, staffLinkMessage } from "@/core/auth/staff-links";
import { LinkProblem, SetPasswordForm } from "../../_components/set-password-form";
import { acceptInviteAction } from "./actions";

// Depends on the link's state at request time, so navigation here is never instant.
export const instant = false;

export const metadata: Metadata = { title: "Set your password" };

// FR-ADM-002: the invite link. Opening it only checks it; setting the password uses it up.
export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  await connection(); // per request: checking a link needs the current time
  const link = await checkStaffLink("INVITE", token);
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-8 px-gutter py-16">
      <p className="text-[18px] font-bold uppercase tracking-logo">I-BRANDZ</p>
      <h1 className="text-title font-medium">Set your password</h1>
      {link.ok ? (
        <>
          <p className="text-body">Hello {link.name}. Choose a password for the I-BRANDZ admin.</p>
          <SetPasswordForm action={acceptInviteAction} token={token} submitLabel="Set password" />
        </>
      ) : (
        <LinkProblem message={staffLinkMessage("INVITE", link.reason)} />
      )}
    </main>
  );
}
