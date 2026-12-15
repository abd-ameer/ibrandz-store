// FR-MKT-006, FR-MKT-007: email addresses are compared without caring about capital letters.
// No server-only code: the footer form and the tests may import this.

/** The form an address is stored and compared in: trimmed, lower case. */
export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

// One "@", something on each side, a dot in the domain, no spaces. Deliberately plain: the only real
// proof an address works is a message arriving, and none is sent at sign-up (DEC-107).
const SHAPE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
const MAX_LENGTH = 254;

export function isValidEmail(email: string): boolean {
  const value = normaliseEmail(email);
  return value.length <= MAX_LENGTH && SHAPE.test(value);
}
