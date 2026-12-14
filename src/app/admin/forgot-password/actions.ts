"use server";

import { after } from "next/server";
import { requestPasswordReset } from "@/core/auth/staff-links";

// FR-ADM-001 "Forgot password". No requireRole(): the person cannot log in.
// The same answer whether or not the email has an account; the lookup and the email run after the
// response is sent, so the response time does not tell either.
export type ForgotState = { error?: string; sent?: boolean; email?: string };

export async function forgotPasswordAction(_prev: ForgotState, formData: FormData): Promise<ForgotState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Enter your email." };
  after(() => requestPasswordReset(email));
  return { sent: true };
}
