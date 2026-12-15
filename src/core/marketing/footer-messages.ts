// FR-MKT-007: what the footer form answers. No server-only code: the form and the page read it too.
export const FOOTER_MESSAGES = {
  joined: "You're in! Watch your inbox for new drops.",
  invalid: "Enter a valid email address",
  // The spec gives no wording for a refused sign-up (noted in docs/dev/progress.md).
  limited: "Too many sign-ups from this connection. Please try again later.",
} as const;

export type FooterStatus = keyof typeof FOOTER_MESSAGES;

/** The element id of an answer in the footer form. A form post without JavaScript is sent back to the page
 *  with this as the address fragment, and the page's CSS (:target) shows that answer. */
export function footerAnswerId(status: FooterStatus): string {
  return `footer-signup-${status}`;
}
