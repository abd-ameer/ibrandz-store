// Money is whole LKR stored as integers (CLAUDE.md invariant 5). No floats, no cents.

/** Throws if the value is not a whole, non-negative number of rupees. */
export function assertLKR(amount: number): number {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new Error(`Money must be whole LKR (non-negative integer), got ${amount}`);
  }
  return amount;
}

/** "LKR 2,490". Display only; never parse this back. */
export function formatLKR(amount: number): string {
  assertLKR(amount);
  return `LKR ${amount.toLocaleString("en-US")}`;
}
