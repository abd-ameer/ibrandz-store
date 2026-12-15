// FR-MKT-001: what the Notify me form answers. No server-only code: the form reads it too.
export const ALERT_MESSAGES = {
  invalid: "Enter a valid email address",
  // The spec gives no wording for a refused sign-up or a size that is gone (noted in docs/dev/progress.md).
  limited: "Too many sign-ups from this connection. Please try again later.",
  unavailable: "Sorry, this size is no longer available.",
} as const;

export type AlertRefusal = keyof typeof ALERT_MESSAGES;

/** The on-screen answer after a saved alert (FR-MKT-001), e.g. "We'll email you when Black / M is back." */
export function alertSavedMessage(label: string): string {
  return `We'll email you when ${label} is back.`;
}
