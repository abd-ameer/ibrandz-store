"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { footerSignUp } from "@/core/marketing/footer-sign-up";
import { FOOTER_MESSAGES, footerAnswerId, type FooterStatus } from "@/core/marketing/footer-messages";

// FR-MKT-007. Thin: the rules (email check, limit, consent record) live in src/core/marketing.
export type FooterSignUpState = { message?: string; error?: string; email?: string };

/** The visitor's IP: the first value of x-forwarded-for. Nothing host-specific (DEC-186). */
function visitorIp(h: Headers): string | null {
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
}

/** The page the form was on (same site only); "/" if it cannot be told. */
function returnAddress(h: Headers): string {
  try {
    const from = new URL(h.get("referer") ?? "");
    if (from.host !== h.get("host")) return "/";
    return from.pathname + from.search;
  } catch {
    return "/";
  }
}

export async function footerSignUpAction(
  _prev: FooterSignUpState,
  formData: FormData,
): Promise<FooterSignUpState> {
  const email = String(formData.get("email") ?? "").trim();
  const h = await headers();
  const result = await footerSignUp(email, visitorIp(h));
  const status: FooterStatus = result.ok ? "joined" : result.reason;

  // A post without JavaScript has no Next-Action header. Next.js cannot send the page back with the answer
  // in it, and anything it reads per request (a ?query) arrives in a block that only a script shows. So it
  // goes back to the same page with the answer as the address fragment: the footer holds all three answers
  // in its static HTML and CSS :target shows the one named.
  if (!h.get("next-action")) redirect(`${returnAddress(h)}#${footerAnswerId(status)}`);

  if (status === "joined") return { message: FOOTER_MESSAGES.joined };
  return { error: FOOTER_MESSAGES[status as "invalid" | "limited"], email };
}
