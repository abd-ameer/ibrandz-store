// Test fixture for back-in-stock alerts (FR-MKT-001, FR-MKT-017). Vitest and Playwright.
import { normaliseEmail } from "../marketing/email-address";
import { testDb } from "./staff";

/** Deletes the alerts of these emails (matched ignoring capitals). Not the Subscriber: see deleteTestSubscribers(). */
export async function deleteTestAlerts(emails: string[]): Promise<void> {
  if (emails.length === 0) return;
  await testDb().alert.deleteMany({ where: { emailLower: { in: emails.map(normaliseEmail) } } });
}
