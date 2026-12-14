import "server-only";
import { z } from "zod";
import { audit } from "../audit";
import { db } from "../db";
import { Prisma } from "../generated/prisma/client";
import type { Role, StaffStatus, StaffTokenKind } from "../generated/prisma/enums";
import { roleAllows } from "./permissions";
import { ForbiddenError } from "./require-role";
import type { SessionStaff } from "./session";
import { sendStaffEmail, type StaffEmail } from "./staff-emails";
import { newToken } from "./tokens";

// Settings → Staff (FR-ADM-002, FR-ADM-003, FR-ADM-004; 01 §4 "Staff": Owner only).
// The admin action calls requireRole("staff.manage") first; every helper here checks the role again.
// Each change and its audit() row commit together; the email goes out after the commit.
// Accounts are never deleted (FR-ADM-003). The Owner never sees or sets a password (FR-ADM-002).

export const INVITE_TTL_MS = 48 * 60 * 60 * 1000; // FR-ADM-002
export const RESET_TTL_MS = 60 * 60 * 1000; // FR-ADM-001

export type StaffResult = { ok: true } | { ok: false; error: string };
export type EnableResult = { ok: true; inviteSent: boolean } | { ok: false; error: string };
export type InviteResult =
  { ok: true; staffId: string } | { ok: false; field: "name" | "email"; error: string };

export type StaffListItem = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: StaffStatus;
  createdAt: Date;
};

const EMAIL_TAKEN = "This email already belongs to a staff account.";
const NOT_FOUND = { ok: false, error: "This staff member was not found." } as const;

function assertStaffManager(actor: SessionStaff): void {
  if (!roleAllows(actor.role, "staff.manage")) throw new ForbiddenError("WRONG_ROLE", "staff.manage");
}

function isUniqueViolation(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

/** Makes a single-use link token. Only its hash is stored (docs/tech/architecture.md §9). */
export async function issueStaffToken(
  tx: Prisma.TransactionClient,
  staffId: string,
  kind: StaffTokenKind,
  now: Date,
): Promise<{ tokenId: string; token: string }> {
  const { token, hash } = newToken();
  const ttl = kind === "INVITE" ? INVITE_TTL_MS : RESET_TTL_MS;
  const row = await tx.staffToken.create({
    data: { staffId, kind, tokenHash: hash, createdAt: now, expiresAt: new Date(now.getTime() + ttl) },
  });
  return { tokenId: row.id, token };
}

/** Stops every open link of this kind (or of every kind) for a staff member. */
async function revokeOpenTokens(
  tx: Prisma.TransactionClient,
  staffId: string,
  now: Date,
  kind?: StaffTokenKind,
): Promise<void> {
  await tx.staffToken.updateMany({
    where: { staffId, usedAt: null, revokedAt: null, ...(kind && { kind }) },
    data: { revokedAt: now },
  });
}

async function lockStaff(tx: Prisma.TransactionClient, staffId: string) {
  await tx.$executeRaw`SELECT 1 FROM "Staff" WHERE "id" = ${staffId} FOR UPDATE`;
  return tx.staff.findUnique({ where: { id: staffId } });
}

/** Everyone, Owner first, then by name. */
export async function listStaff(actor: SessionStaff): Promise<StaffListItem[]> {
  assertStaffManager(actor);
  const rows = await db.staff.findMany({
    select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });
  return rows;
}

const inviteInput = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(100, "Use at most 100 characters."),
  email: z
    .string()
    .trim()
    .max(254, "Enter a valid email address.")
    .pipe(z.email("Enter a valid email address.")),
});

/** FR-ADM-002: adds an Invited Store Manager and emails a link that works once for 48 hours. */
export async function inviteStaff(
  actor: SessionStaff,
  input: { name: string; email: string },
  now: Date = new Date(),
): Promise<InviteResult> {
  assertStaffManager(actor);
  const parsed = inviteInput.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, field: issue.path[0] === "name" ? "name" : "email", error: issue.message };
  }
  const { name, email } = parsed.data;

  let mail: StaffEmail;
  let staffId: string;
  try {
    ({ mail, staffId } = await db.$transaction(async (tx) => {
      // FR-ADM-002: one account per email, enforced by the unique emailLower column.
      const staff = await tx.staff.create({
        data: { name, email, emailLower: email.toLowerCase(), role: "STORE_MANAGER", status: "INVITED" },
      });
      const { tokenId, token } = await issueStaffToken(tx, staff.id, "INVITE", now);
      await audit(tx, {
        staffId: actor.staffId,
        action: "staff.invite",
        entityType: "Staff",
        entityId: staff.id,
        after: { name, email, role: staff.role, status: staff.status },
      });
      return {
        staffId: staff.id,
        mail: { kind: "invite", tokenId, token, to: email, name, role: staff.role } satisfies StaffEmail,
      };
    }));
  } catch (err) {
    if (isUniqueViolation(err)) return { ok: false, field: "email", error: EMAIL_TAKEN };
    throw err;
  }
  await sendStaffEmail(mail);
  return { ok: true, staffId };
}

/** FR-ADM-002: a new invite link for someone still Invited. The old link stops working. */
export async function resendInvite(
  actor: SessionStaff,
  staffId: string,
  now: Date = new Date(),
): Promise<StaffResult> {
  assertStaffManager(actor);
  const result = await db.$transaction(async (tx) => {
    const staff = await lockStaff(tx, staffId);
    if (!staff) return NOT_FOUND;
    if (staff.status !== "INVITED")
      return {
        ok: false,
        error: "Only someone who has not set a password yet can be sent an invite.",
      } as const;
    await revokeOpenTokens(tx, staff.id, now, "INVITE");
    const { tokenId, token } = await issueStaffToken(tx, staff.id, "INVITE", now);
    await audit(tx, {
      staffId: actor.staffId,
      action: "staff.resendInvite",
      entityType: "Staff",
      entityId: staff.id,
    });
    const mail: StaffEmail = {
      kind: "invite",
      tokenId,
      token,
      to: staff.email,
      name: staff.name,
      role: staff.role,
    };
    return { ok: true, mail } as const;
  });
  if (!result.ok) return result;
  await sendStaffEmail(result.mail);
  return { ok: true };
}

/**
 * FR-ADM-003: disables a Store Manager. All their sessions end at once and their open invite and reset
 * links stop working. FR-ADM-004: the Owner cannot be disabled.
 */
export async function disableStaff(
  actor: SessionStaff,
  staffId: string,
  now: Date = new Date(),
): Promise<StaffResult> {
  assertStaffManager(actor);
  return db.$transaction(async (tx) => {
    const staff = await lockStaff(tx, staffId);
    if (!staff) return NOT_FOUND;
    if (staff.role === "OWNER") return { ok: false, error: "The Owner account cannot be disabled." } as const;
    if (staff.status === "DISABLED")
      return { ok: false, error: "This account is already disabled." } as const;
    await tx.staff.update({ where: { id: staff.id }, data: { status: "DISABLED", disabledAt: now } });
    await tx.session.updateMany({ where: { staffId: staff.id, revokedAt: null }, data: { revokedAt: now } });
    await revokeOpenTokens(tx, staff.id, now);
    await audit(tx, {
      staffId: actor.staffId,
      action: "staff.disable",
      entityType: "Staff",
      entityId: staff.id,
      before: { status: staff.status },
      after: { status: "DISABLED" },
    });
    return { ok: true } as const;
  });
}

/**
 * FR-ADM-003: re-enables a disabled account. Someone who had set a password is Active again. Someone
 * disabled before they ever set a password goes back to Invited and is sent a new invite link (48 hours)
 * in the same action, so the Owner does not also need "Resend invite" (Abdullah, 2026-12-14; DEC-168 to 171).
 */
export async function enableStaff(
  actor: SessionStaff,
  staffId: string,
  now: Date = new Date(),
): Promise<EnableResult> {
  assertStaffManager(actor);
  const result = await db.$transaction(async (tx) => {
    const staff = await lockStaff(tx, staffId);
    if (!staff) return NOT_FOUND;
    if (staff.status !== "DISABLED") return { ok: false, error: "This account is not disabled." } as const;
    const status: StaffStatus = staff.passwordHash ? "ACTIVE" : "INVITED";
    await tx.staff.update({
      where: { id: staff.id },
      data: { status, disabledAt: null, failedLoginCount: 0, lockedUntil: null },
    });
    let mail: StaffEmail | undefined;
    if (status === "INVITED") {
      await revokeOpenTokens(tx, staff.id, now, "INVITE"); // Disable already did; kept so only one link works
      const { tokenId, token } = await issueStaffToken(tx, staff.id, "INVITE", now);
      mail = { kind: "invite", tokenId, token, to: staff.email, name: staff.name, role: staff.role };
    }
    await audit(tx, {
      staffId: actor.staffId,
      action: "staff.enable",
      entityType: "Staff",
      entityId: staff.id,
      before: { status: "DISABLED" },
      after: { status, inviteSent: !!mail },
    });
    return { ok: true, mail } as const;
  });
  if (!result.ok) return result;
  if (result.mail) await sendStaffEmail(result.mail);
  return { ok: true, inviteSent: !!result.mail };
}

/** FR-ADM-003: the Owner sends a password reset link (1 hour, single use) from the staff list. */
export async function sendPasswordReset(
  actor: SessionStaff,
  staffId: string,
  now: Date = new Date(),
): Promise<StaffResult> {
  assertStaffManager(actor);
  const result = await db.$transaction(async (tx) => {
    const staff = await lockStaff(tx, staffId);
    if (!staff) return NOT_FOUND;
    if (staff.status !== "ACTIVE")
      return { ok: false, error: "Only an active account can be sent a password reset." } as const;
    const { tokenId, token } = await issueStaffToken(tx, staff.id, "PASSWORD_RESET", now);
    await audit(tx, {
      staffId: actor.staffId,
      action: "staff.sendPasswordReset",
      entityType: "Staff",
      entityId: staff.id,
    });
    const mail: StaffEmail = { kind: "reset", tokenId, token, to: staff.email, name: staff.name };
    return { ok: true, mail } as const;
  });
  if (!result.ok) return result;
  await sendStaffEmail(result.mail);
  return { ok: true };
}

export type EnsureOwnerResult = {
  result: "created" | "reinvited" | "unchanged";
  ownerEmail: string;
  invite?: Extract<StaffEmail, { kind: "invite" }>;
};

/**
 * FR-ADM-004: the seed's Owner step, inside the caller's transaction. Creates the one Owner as Invited
 * with an invite link. Running it again changes nothing, except that an Owner still Invited whose link
 * has expired or been used gets a new one. Never creates a second Owner (also a partial unique index).
 */
export async function ensureOwner(
  tx: Prisma.TransactionClient,
  input: { email: string; name: string },
  now: Date,
): Promise<EnsureOwnerResult> {
  const email = input.email.trim();
  const name = input.name.trim();
  if (!z.email().safeParse(email).success)
    throw new Error(`SEED_OWNER_EMAIL is not a valid email: "${email}"`);
  if (!name) throw new Error("SEED_OWNER_NAME is empty");

  const existing = await tx.staff.findFirst({ where: { role: "OWNER" } });
  if (existing) {
    if (existing.status !== "INVITED") return { result: "unchanged", ownerEmail: existing.email };
    const open = await tx.staffToken.count({
      where: { staffId: existing.id, kind: "INVITE", usedAt: null, revokedAt: null, expiresAt: { gt: now } },
    });
    if (open > 0) return { result: "unchanged", ownerEmail: existing.email };
    await revokeOpenTokens(tx, existing.id, now, "INVITE");
    const { tokenId, token } = await issueStaffToken(tx, existing.id, "INVITE", now);
    await audit(tx, {
      staffId: null,
      action: "staff.resendInvite",
      entityType: "Staff",
      entityId: existing.id,
    });
    return {
      result: "reinvited",
      ownerEmail: existing.email,
      invite: { kind: "invite", tokenId, token, to: existing.email, name: existing.name, role: "OWNER" },
    };
  }

  const taken = await tx.staff.findUnique({ where: { emailLower: email.toLowerCase() } });
  if (taken)
    throw new Error(`${email} already belongs to a Store Manager account; use another SEED_OWNER_EMAIL`);
  const owner = await tx.staff.create({
    data: { name, email, emailLower: email.toLowerCase(), role: "OWNER", status: "INVITED" },
  });
  const { tokenId, token } = await issueStaffToken(tx, owner.id, "INVITE", now);
  await audit(tx, {
    staffId: null,
    action: "staff.seedOwner",
    entityType: "Staff",
    entityId: owner.id,
    after: { name, email, role: "OWNER", status: "INVITED" },
  });
  return {
    result: "created",
    ownerEmail: email,
    invite: { kind: "invite", tokenId, token, to: email, name, role: "OWNER" },
  };
}

/** FR-ADM-004: run by prisma/seed.ts. Creates the Owner (once) and queues the invite email. */
export async function seedOwner(input: { email: string; name: string }): Promise<EnsureOwnerResult> {
  const now = new Date();
  let outcome: EnsureOwnerResult;
  try {
    outcome = await db.$transaction((tx) => ensureOwner(tx, input, now));
  } catch (err) {
    // A second seed run at the same moment made the Owner first (Staff_single_owner index).
    if (!isUniqueViolation(err)) throw err;
    outcome = await db.$transaction((tx) => ensureOwner(tx, input, now));
  }
  if (outcome.invite) await sendStaffEmail(outcome.invite);
  return outcome;
}
