import type { Metadata } from "next";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Forgot password" };

// FR-ADM-001: "Forgot password" emails a reset link that works once and expires after 1 hour.
export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-8 px-gutter py-16">
      <p className="text-[18px] font-bold uppercase tracking-logo">I-BRANDZ</p>
      <h1 className="text-title font-medium">Forgot password</h1>
      <p className="text-body">
        Enter the email you log in with. We will send you a link to choose a new password.
      </p>
      <ForgotForm />
    </main>
  );
}
