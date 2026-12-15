import "server-only";
import { db } from "./db";
import { hashToken } from "./auth/tokens";

// FR-MKT-007, FR-MKT-001 rule 6, DEC-186: sign-up limit per IP. Kept in the database because serverless
// hosts do not share memory between instances. Only the hash of the IP is stored.
export type RateLimitBucket = "footer-signup" | "back-in-stock";
export type RateLimitOptions = { max: number; windowMinutes: number };

const KEEP_HOURS = 24;

/**
 * Counts one hit for `ip` in `bucket` and says whether it is allowed. The (max + 1)th hit inside the
 * window is refused and not recorded. Rows older than 24 hours are deleted during each check (DEC-186).
 * No IP: the limit is skipped and a warning logged, never one shared key for everyone (DEC-186).
 */
export async function checkRateLimit(
  bucket: RateLimitBucket,
  ip: string | null | undefined,
  { max, windowMinutes }: RateLimitOptions,
): Promise<{ allowed: boolean }> {
  const address = ip?.trim();
  if (!address) {
    console.warn(`rate-limit: no IP could be read, limit skipped for "${bucket}"`);
    return { allowed: true };
  }
  const keyHash = hashToken(address);

  return db.$transaction(async (tx) => {
    // One check at a time per bucket and IP, so ten requests at once cannot all see "9 so far".
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${bucket + ":" + keyHash}))`;

    const now = Date.now();
    await tx.rateLimitHit.deleteMany({
      where: { createdAt: { lt: new Date(now - KEEP_HOURS * 3_600_000) } },
    });
    const used = await tx.rateLimitHit.count({
      where: { bucket, keyHash, createdAt: { gte: new Date(now - windowMinutes * 60_000) } },
    });
    if (used >= max) return { allowed: false };

    await tx.rateLimitHit.create({ data: { bucket, keyHash } });
    return { allowed: true };
  });
}
