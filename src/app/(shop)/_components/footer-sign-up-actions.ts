"use server";

import { headers } from "next/headers";
import { FOOTER_MESSAGES, footerSignUp } from "@/core/marketing/footer-sign-up";

// FR-MKT-007. Thin: the rules (email check, limit, consent record) live in src/core/marketing.
export type FooterSignUpState = { message?: string; error?: string; email?: string };

/** The visitor's IP: the first value of x-forwarded-for. Nothing host-specific (DEC-186). */
async function visitorIp(): Promise<string | null> {
  const forwarded = (await headers()).get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || null;
}

export async function footerSignUpAction(
  _prev: FooterSignUpState,
  formData: FormData,
): Promise<FooterSignUpState> {
  const email = String(formData.get("email") ?? "").trim();
  const result = await footerSignUp(email, await visitorIp());
  if (result.ok) return { message: FOOTER_MESSAGES.joined };
  return { error: FOOTER_MESSAGES[result.reason], email };
}
