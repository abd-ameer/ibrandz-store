import "server-only";
import { db } from "../db";
import { checkRateLimit } from "../rate-limit";
import { isValidEmail } from "./email-address";
export { FOOTER_MESSAGES } from "./footer-messages";
import { subscribe } from "./subscribe";

// FR-MKT-007. The answer is the same for a new and an already subscribed email.
export const FOOTER_SIGN_UP_LIMIT = { max: 10, windowMinutes: 60 } as const;

export type FooterSignUpResult = { ok: true } | { ok: false; reason: "invalid" | "limited" };

export async function footerSignUp(email: string, ip: string | null): Promise<FooterSignUpResult> {
  if (!isValidEmail(email)) return { ok: false, reason: "invalid" };
  const { allowed } = await checkRateLimit("footer-signup", ip, FOOTER_SIGN_UP_LIMIT);
  if (!allowed) return { ok: false, reason: "limited" };

  await db.$transaction((tx) => subscribe(tx, { email, source: "FOOTER" }));
  return { ok: true };
}
