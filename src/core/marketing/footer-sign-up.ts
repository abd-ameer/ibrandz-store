import "server-only";
import { db } from "../db";
import { checkRateLimit } from "../rate-limit";
import { isValidEmail } from "./email-address";
import { subscribe } from "./subscribe";

// FR-MKT-007. The answer is the same for a new and an already subscribed email.
export const FOOTER_SIGN_UP_LIMIT = { max: 10, windowMinutes: 60 } as const;

export const FOOTER_MESSAGES = {
  joined: "You're in! Watch your inbox for new drops.",
  invalid: "Enter a valid email address",
  // The spec gives no wording for a refused sign-up (noted in docs/dev/progress.md).
  limited: "Too many sign-ups from this connection. Please try again later.",
} as const;

export type FooterSignUpResult = { ok: true } | { ok: false; reason: "invalid" | "limited" };

export async function footerSignUp(email: string, ip: string | null): Promise<FooterSignUpResult> {
  if (!isValidEmail(email)) return { ok: false, reason: "invalid" };
  const { allowed } = await checkRateLimit("footer-signup", ip, FOOTER_SIGN_UP_LIMIT);
  if (!allowed) return { ok: false, reason: "limited" };

  await db.$transaction((tx) => subscribe(tx, { email, source: "FOOTER" }));
  return { ok: true };
}
