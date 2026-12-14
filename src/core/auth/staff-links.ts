import "server-only";
import { audit } from "../audit";
import { db } from "../db";
import type { StaffTokenKind } from "../generated/prisma/enums";
import { checkNewPassword, hashPassword } from "./password";
import { issueStaffToken } from "./staff";
import { sendStaffEmail } from "./staff-emails";
import { hashToken } from "./tokens";

// The emailed links: accept an invite (FR-ADM-002) and reset a password (FR-ADM-001). Both work once;
// an invite for 48 hours, a reset for 1 hour. Opening the page only checks the link; setting the password
// uses it up. A dead invite link says why (DEC-172): "A newer invite was sent for this account" when a newer
// invite exists (Resend invite, or Re-enable's automatic invite, DEC-170), even if the old link had time
// left; otherwise "This invite has expired" (past 48 hours, or cancelled by Disable, DEC-169).

export type LinkProblem = "USED" | "EXPIRED" | "REPLACED"; // REPLACED: invites only
export type LinkCheck = { ok: true; name: string } | { ok: false; reason: LinkProblem };
export type UseLinkResult =
  { ok: true } | { ok: false; error: "password"; message: string } | { ok: false; error: LinkProblem };

// The account state each link needs: an invite is for someone not yet Active, a reset for an Active account.
const NEEDS = { INVITE: "INVITED", PASSWORD_RESET: "ACTIVE" } as const;

/** What the person sees instead of the form. */
export function staffLinkMessage(kind: StaffTokenKind, reason: LinkProblem): string {
  if (reason === "USED") return "This link has already been used.";
  if (kind === "PASSWORD_RESET")
    return "This reset link has expired. Ask for a new one on the Forgot password page.";
  if (reason === "REPLACED")
    return "A newer invite was sent for this account. Use the link in the newest email.";
  return "This invite has expired. Ask the Owner to send a new invite.";
}

/** Checks a link without using it (for showing the page). */
export async function checkStaffLink(
  kind: StaffTokenKind,
  token: string,
  now: Date = new Date(),
): Promise<LinkCheck> {
  if (!token) return { ok: false, reason: "EXPIRED" };
  const row = await db.staffToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      kind: true,
      staffId: true,
      createdAt: true,
      usedAt: true,
      revokedAt: true,
      expiresAt: true,
      staff: { select: { name: true, status: true } },
    },
  });
  if (!row || row.kind !== kind) return { ok: false, reason: "EXPIRED" };
  if (row.usedAt) return { ok: false, reason: "USED" };
  if (row.revokedAt || row.expiresAt <= now || row.staff.status !== NEEDS[kind]) {
    if (kind === "INVITE") {
      const newer = await db.staffToken.count({
        where: { staffId: row.staffId, kind: "INVITE", createdAt: { gt: row.createdAt } },
      });
      if (newer > 0) return { ok: false, reason: "REPLACED" };
    }
    return { ok: false, reason: "EXPIRED" };
  }
  return { ok: true, name: row.staff.name };
}

class LinkGone extends Error {
  constructor(readonly reason: LinkProblem) {
    super(reason);
  }
}

async function redeemLink(
  kind: StaffTokenKind,
  token: string,
  password: string,
  now: Date,
): Promise<UseLinkResult> {
  const problem = checkNewPassword(password); // FR-ADM-001: at least 10 characters
  if (problem) return { ok: false, error: "password", message: problem };
  const checked = await checkStaffLink(kind, token, now);
  if (!checked.ok) return { ok: false, error: checked.reason };
  const passwordHash = await hashPassword(password); // slow: outside the transaction

  try {
    await db.$transaction(async (tx) => {
      // Single use: only one request can claim the link, even two at the same moment.
      const [claimed] = await tx.staffToken.updateManyAndReturn({
        where: { tokenHash: hashToken(token), kind, usedAt: null, revokedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
        select: { staffId: true },
      });
      if (!claimed) {
        const again = await checkStaffLink(kind, token, now);
        throw new LinkGone(again.ok ? "EXPIRED" : again.reason);
      }
      const { staffId } = claimed;
      const changed = await tx.staff.updateMany({
        where: { id: staffId, status: NEEDS[kind] },
        data: { passwordHash, status: "ACTIVE", failedLoginCount: 0, lockedUntil: null },
      });
      if (changed.count === 0) throw new LinkGone("EXPIRED"); // disabled meanwhile: undo the claim
      // Other open links of the same kind stop working.
      await tx.staffToken.updateMany({
        where: { staffId, kind, usedAt: null, revokedAt: null },
        data: { revokedAt: now },
      });
      // A new password signs out every existing session.
      if (kind === "PASSWORD_RESET")
        await tx.session.updateMany({ where: { staffId, revokedAt: null }, data: { revokedAt: now } });
      await audit(tx, {
        staffId,
        action: kind === "INVITE" ? "staff.acceptInvite" : "staff.resetPassword",
        entityType: "Staff",
        entityId: staffId,
        ...(kind === "INVITE" && { before: { status: "INVITED" }, after: { status: "ACTIVE" } }),
      });
    });
  } catch (err) {
    if (err instanceof LinkGone) return { ok: false, error: err.reason };
    throw err;
  }
  return { ok: true };
}

/** FR-ADM-002: the invited person sets their own password and becomes Active. */
export function acceptInvite(
  token: string,
  password: string,
  now: Date = new Date(),
): Promise<UseLinkResult> {
  return redeemLink("INVITE", token, password, now);
}

/** FR-ADM-001: sets a new password from a reset link. */
export function resetPassword(
  token: string,
  password: string,
  now: Date = new Date(),
): Promise<UseLinkResult> {
  return redeemLink("PASSWORD_RESET", token, password, now);
}

/**
 * FR-ADM-001 "Forgot password": emails a reset link if the email belongs to an Active account.
 * Returns nothing either way, so the page never reveals whether an account exists. Call it from
 * `after()` so the response time does not reveal it either.
 */
export async function requestPasswordReset(email: string, now: Date = new Date()): Promise<void> {
  const emailLower = email.trim().toLowerCase();
  if (!emailLower) return;
  const staff = await db.staff.findUnique({ where: { emailLower } });
  if (!staff || staff.status !== "ACTIVE") return;
  const { tokenId, token } = await db.$transaction((tx) =>
    issueStaffToken(tx, staff.id, "PASSWORD_RESET", now),
  );
  await sendStaffEmail({ kind: "reset", tokenId, token, to: staff.email, name: staff.name });
}
