// Random tokens for sessions, invites, resets and order links (docs/tech/architecture.md §9):
// 32 random bytes; only the SHA-256 hash is stored.
import { createHash, randomBytes } from "node:crypto";

export function newToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
