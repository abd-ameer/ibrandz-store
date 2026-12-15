// Test fixture for the email list and the sign-up limit (FR-MKT-006, FR-MKT-007). Vitest and Playwright.
import { hashToken } from "../auth/tokens";
import { normaliseEmail } from "../marketing/email-address";
import { testDb } from "./staff";

/** Deletes these subscribers and their consent events. Emails are matched ignoring capitals. */
export async function deleteTestSubscribers(emails: string[]): Promise<void> {
  if (emails.length === 0) return;
  const emailLower = { in: emails.map(normaliseEmail) };
  const db = testDb();
  await db.consentEvent.deleteMany({ where: { subscriber: { emailLower } } });
  await db.subscriber.deleteMany({ where: { emailLower } });
}

/** Clears the sign-up limit: every hit in the bucket, or only those of one IP. */
export async function clearRateLimit(bucket: string, ip?: string): Promise<void> {
  await testDb().rateLimitHit.deleteMany({ where: { bucket, ...(ip ? { keyHash: hashToken(ip) } : {}) } });
}
