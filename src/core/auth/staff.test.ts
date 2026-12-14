import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, type TestContext } from "vitest";
import {
  createTestSession,
  createTestStaff,
  deleteTestStaff,
  testDb,
  testOwner,
  TEST_PASSWORD,
} from "../test/staff";
import { logIn } from "./login";
import { authorize, ForbiddenError } from "./require-role";
import { readSession, revokeSession, type SessionStaff } from "./session";
import {
  disableStaff,
  enableStaff,
  ensureOwner,
  INVITE_TTL_MS,
  inviteStaff,
  listStaff,
  RESET_TTL_MS,
  resendInvite,
  sendPasswordReset,
} from "./staff";
import {
  acceptInvite,
  checkStaffLink,
  requestPasswordReset,
  resetPassword,
  staffLinkMessage,
} from "./staff-links";

// FR-ADM-001 to 004 on the real Postgres (and Mailpit for the emails). Links are read from the outbox row,
// the way the person would read them from the email.

const NEW_PASSWORD = "new-password-123";
const HOUR = 60 * 60 * 1000;
const created: string[] = [];
let owner: { id: string; created: boolean } | null;
let ownerActor: SessionStaff;
let ownerSession = "";

beforeAll(async () => {
  owner = await testOwner();
  if (!owner) return;
  ownerSession = await createTestSession(owner.id);
  ownerActor = await authorize(ownerSession, "staff.manage");
});

afterAll(async () => {
  await deleteTestStaff([...created, ...(owner?.created ? [owner.id] : [])]);
  if (owner && !owner.created) await revokeSession(ownerSession);
});

function needOwner(ctx: TestContext) {
  if (!owner) ctx.skip(); // the existing Owner is not Active yet
}

const newEmail = () => `test-${randomBytes(6).toString("hex")}@example.com`;

/** Every token sent to this address in emails of this kind, oldest first. */
async function linksSent(to: string, kind: "staff-invite" | "staff-password-reset"): Promise<string[]> {
  const rows = await testDb().emailMessage.findMany({ where: { to, kind }, orderBy: { createdAt: "asc" } });
  return rows.map((r) => r.text.match(/\/admin\/(?:invite|reset-password)\/([\w-]+)/)![1]);
}

async function invite(name = "New Manager", email = newEmail()) {
  const result = await inviteStaff(ownerActor, { name, email });
  if (!result.ok) throw new Error(result.error);
  created.push(result.staffId);
  const [token] = await linksSent(email, "staff-invite");
  return { id: result.staffId, email, token };
}

async function activeManager() {
  const sm = await createTestStaff();
  created.push(sm.id);
  return sm;
}

describe("staff accounts", () => {
  it("FR-ADM-002: an invite link used once shows 'This link has already been used' when opened again", async (ctx) => {
    needOwner(ctx);
    const person = await invite();
    const row = await testDb().staff.findUniqueOrThrow({ where: { id: person.id } });
    expect(row).toMatchObject({ role: "STORE_MANAGER", status: "INVITED", passwordHash: null });

    // Only the hash of the link's token is stored.
    const stored = await testDb().staffToken.findFirstOrThrow({ where: { staffId: person.id } });
    expect(stored.tokenHash).not.toBe(person.token);
    expect(stored.expiresAt.getTime() - stored.createdAt.getTime()).toBe(INVITE_TTL_MS);

    await expect(checkStaffLink("INVITE", person.token)).resolves.toEqual({ ok: true, name: "New Manager" });
    // FR-ADM-001: 9 characters is refused at set time, and the link still works afterwards.
    await expect(acceptInvite(person.token, "123456789")).resolves.toEqual({
      ok: false,
      error: "password",
      message: "Password must be at least 10 characters.",
    });
    await expect(acceptInvite(person.token, NEW_PASSWORD)).resolves.toEqual({ ok: true });
    expect((await testDb().staff.findUniqueOrThrow({ where: { id: person.id } })).status).toBe("ACTIVE");
    expect((await logIn({ email: person.email, password: NEW_PASSWORD })).ok).toBe(true);

    await expect(checkStaffLink("INVITE", person.token)).resolves.toEqual({ ok: false, reason: "USED" });
    await expect(acceptInvite(person.token, "another-password-1")).resolves.toEqual({
      ok: false,
      error: "USED",
    });
    expect(staffLinkMessage("INVITE", "USED")).toBe("This link has already been used.");

    const audit = await testDb().auditLog.findMany({
      where: { entityId: person.id },
      orderBy: { createdAt: "asc" },
    });
    expect(audit.map((a) => [a.action, a.staffId])).toEqual([
      ["staff.invite", owner!.id],
      ["staff.acceptInvite", person.id],
    ]);
  });

  it("FR-ADM-002: an invite link that ran past 48 hours with no newer invite sent shows 'This invite has expired.'", async (ctx) => {
    needOwner(ctx);
    const person = await invite();
    const later = new Date(Date.now() + INVITE_TTL_MS + 1000);
    expect(staffLinkMessage("INVITE", "EXPIRED")).toMatch(/^This invite has expired\./);
    expect(staffLinkMessage("PASSWORD_RESET", "EXPIRED")).toMatch(/^This reset link has expired\./);
    await expect(checkStaffLink("INVITE", person.token, later)).resolves.toEqual({
      ok: false,
      reason: "EXPIRED",
    });
    await expect(acceptInvite(person.token, NEW_PASSWORD, later)).resolves.toEqual({
      ok: false,
      error: "EXPIRED",
    });
    expect((await testDb().staff.findUniqueOrThrow({ where: { id: person.id } })).status).toBe("INVITED");
  });

  it("FR-ADM-002: an invite link replaced by a newer one (Resend invite, or Re-enable's auto-resend) shows 'A newer invite was sent for this account', even before 48 hours", async (ctx) => {
    needOwner(ctx);
    expect(staffLinkMessage("INVITE", "REPLACED")).toMatch(/^A newer invite was sent for this account\./);

    // Resend invite: the old link still had nearly 48 hours left.
    const resent = await invite();
    await resendInvite(ownerActor, resent.id);
    await expect(checkStaffLink("INVITE", resent.token)).resolves.toEqual({ ok: false, reason: "REPLACED" });
    await expect(acceptInvite(resent.token, NEW_PASSWORD)).resolves.toEqual({ ok: false, error: "REPLACED" });

    // Disable cancels the link with no newer invite yet (DEC-169): expired. Re-enable sends one: replaced.
    const reenabled = await invite();
    await disableStaff(ownerActor, reenabled.id);
    await expect(checkStaffLink("INVITE", reenabled.token)).resolves.toEqual({
      ok: false,
      reason: "EXPIRED",
    });
    await enableStaff(ownerActor, reenabled.id);
    await expect(checkStaffLink("INVITE", reenabled.token)).resolves.toEqual({
      ok: false,
      reason: "REPLACED",
    });

    // Past 48 hours and then resent: a newer invite exists, so it says so.
    const late = await invite();
    const later = new Date(Date.now() + INVITE_TTL_MS + 1000);
    await resendInvite(ownerActor, late.id, later);
    await expect(checkStaffLink("INVITE", late.token, later)).resolves.toEqual({
      ok: false,
      reason: "REPLACED",
    });
  });

  it("FR-ADM-002: a Store Manager opening the Staff page address directly is refused", async () => {
    const sm = await activeManager();
    const token = await createTestSession(sm.id);
    await expect(authorize(token, "staff.manage")).rejects.toMatchObject({ reason: "WRONG_ROLE" });
    // The core helpers check again, so a forged call is refused too.
    const actor = await authorize(token);
    await expect(listStaff(actor)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(inviteStaff(actor, { name: "X", email: newEmail() })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(disableStaff(actor, sm.id)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(sendPasswordReset(actor, sm.id)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("FR-ADM-002: Resend invite makes the old link stop working; an email can belong to only one staff account", async (ctx) => {
    needOwner(ctx);
    const person = await invite();
    await expect(resendInvite(ownerActor, person.id)).resolves.toEqual({ ok: true });
    const [oldToken, freshToken] = await linksSent(person.email, "staff-invite");
    expect(oldToken).toBe(person.token);

    await expect(checkStaffLink("INVITE", oldToken)).resolves.toEqual({ ok: false, reason: "REPLACED" });
    await expect(acceptInvite(oldToken, NEW_PASSWORD)).resolves.toEqual({ ok: false, error: "REPLACED" });
    await expect(acceptInvite(freshToken, NEW_PASSWORD)).resolves.toEqual({ ok: true });

    // Same email in other letter case, also twice at the same moment: still one account.
    const results = await Promise.all([
      inviteStaff(ownerActor, { name: "Copy", email: person.email.toUpperCase() }),
      inviteStaff(ownerActor, { name: "Copy", email: person.email }),
    ]);
    expect(results).toEqual([
      { ok: false, field: "email", error: "This email already belongs to a staff account." },
      { ok: false, field: "email", error: "This email already belongs to a staff account." },
    ]);
    expect(await testDb().staff.count({ where: { emailLower: person.email } })).toBe(1);

    const fresh = newEmail();
    const race = await Promise.all([
      inviteStaff(ownerActor, { name: "Race", email: fresh }),
      inviteStaff(ownerActor, { name: "Race", email: fresh }),
    ]);
    for (const r of race) if (r.ok) created.push(r.staffId);
    expect(race.filter((r) => r.ok)).toHaveLength(1);
    expect(await testDb().staff.count({ where: { emailLower: fresh } })).toBe(1);
  });

  it("FR-ADM-003: disabling a Store Manager ends all their sessions at once and blocks login; re-enabling lets them log in again", async (ctx) => {
    needOwner(ctx);
    const sm = await activeManager();
    const sessions = [await createTestSession(sm.id), await createTestSession(sm.id)];
    for (const s of sessions) expect(await readSession(s)).not.toBeNull();

    await expect(disableStaff(ownerActor, sm.id)).resolves.toEqual({ ok: true });
    for (const s of sessions) expect(await readSession(s)).toBeNull();
    expect(await testDb().session.count({ where: { staffId: sm.id, revokedAt: null } })).toBe(0);
    expect(await testDb().staff.findUniqueOrThrow({ where: { id: sm.id } })).toMatchObject({
      status: "DISABLED",
    });
    expect((await logIn({ email: sm.email, password: TEST_PASSWORD })).ok).toBe(false);
    // Never deleted, and a disabled account cannot be sent a reset link.
    await expect(sendPasswordReset(ownerActor, sm.id)).resolves.toMatchObject({ ok: false });

    // Had a password: Active again, and no invite is sent.
    await expect(enableStaff(ownerActor, sm.id)).resolves.toEqual({ ok: true, inviteSent: false });
    expect((await logIn({ email: sm.email, password: TEST_PASSWORD })).ok).toBe(true);
    expect(await linksSent(sm.email, "staff-invite")).toHaveLength(0);

    const audit = await testDb().auditLog.findMany({
      where: { entityId: sm.id },
      orderBy: { createdAt: "asc" },
    });
    expect(audit.map((a) => a.action)).toEqual(["staff.disable", "staff.enable"]);
    expect(audit[0]).toMatchObject({
      staffId: owner!.id,
      before: { status: "ACTIVE" },
      after: { status: "DISABLED" },
    });
  });

  it("FR-ADM-003: re-enabling someone who never set a password sends a new invite in the same action", async (ctx) => {
    needOwner(ctx);
    const person = await invite();
    await expect(disableStaff(ownerActor, person.id)).resolves.toEqual({ ok: true });
    await expect(acceptInvite(person.token, NEW_PASSWORD)).resolves.toEqual({ ok: false, error: "EXPIRED" });

    // No "Resend invite": Re-enable itself emails a fresh 48-hour link.
    await expect(enableStaff(ownerActor, person.id)).resolves.toEqual({ ok: true, inviteSent: true });
    expect((await testDb().staff.findUniqueOrThrow({ where: { id: person.id } })).status).toBe("INVITED");
    const tokens = await linksSent(person.email, "staff-invite");
    expect(tokens).toHaveLength(2);
    const [oldToken, freshToken] = tokens;
    expect(freshToken).not.toBe(oldToken);
    const open = await testDb().staffToken.findMany({
      where: { staffId: person.id, kind: "INVITE", usedAt: null, revokedAt: null },
    });
    expect(open).toHaveLength(1);
    expect(open[0].expiresAt.getTime() - open[0].createdAt.getTime()).toBe(INVITE_TTL_MS);
    const enableAudit = await testDb().auditLog.findFirstOrThrow({
      where: { entityId: person.id, action: "staff.enable" },
    });
    expect(enableAudit.after).toEqual({ status: "INVITED", inviteSent: true });

    await expect(acceptInvite(oldToken, NEW_PASSWORD)).resolves.toEqual({ ok: false, error: "REPLACED" });
    await expect(acceptInvite(freshToken, NEW_PASSWORD)).resolves.toEqual({ ok: true });
    expect((await logIn({ email: person.email, password: NEW_PASSWORD })).ok).toBe(true);
  });

  it("FR-ADM-004: the seed run twice creates one Owner; the Owner cannot be disabled", async (ctx) => {
    // Runs in a transaction that is rolled back, so an existing Owner is untouched.
    class Rollback extends Error {}
    const input = { email: newEmail(), name: "Seed Owner" };
    await testDb()
      .$transaction(async (tx) => {
        await tx.staff.updateMany({ where: { role: "OWNER" }, data: { role: "STORE_MANAGER" } });
        const first = await ensureOwner(tx, input, new Date());
        const second = await ensureOwner(tx, input, new Date());
        const third = await ensureOwner(tx, { email: newEmail(), name: "Other" }, new Date());
        expect([first.result, second.result, third.result]).toEqual(["created", "unchanged", "unchanged"]);
        expect(first.invite?.to).toBe(input.email);
        expect(second.invite).toBeUndefined();
        const owners = await tx.staff.findMany({ where: { role: "OWNER" } });
        expect(owners).toHaveLength(1);
        expect(owners[0]).toMatchObject({ emailLower: input.email, status: "INVITED", passwordHash: null });
        expect(await tx.staffToken.count({ where: { staffId: owners[0].id, kind: "INVITE" } })).toBe(1);
        throw new Rollback();
      })
      .catch((e) => {
        if (!(e instanceof Rollback)) throw e;
      });

    needOwner(ctx);
    await expect(disableStaff(ownerActor, owner!.id)).resolves.toEqual({
      ok: false,
      error: "The Owner account cannot be disabled.",
    });
    expect((await testDb().staff.findUniqueOrThrow({ where: { id: owner!.id } })).status).toBe("ACTIVE");
  });

  it("FR-ADM-001: a reset link works once and stops working after 1 hour", async (ctx) => {
    needOwner(ctx);
    const sm = await activeManager();
    const live = await createTestSession(sm.id);

    // Forgot password: the same answer for an unknown email, and nothing is sent.
    await requestPasswordReset(newEmail());
    await requestPasswordReset(sm.email.toUpperCase());
    const [token] = await linksSent(sm.email, "staff-password-reset");
    const stored = await testDb().staffToken.findFirstOrThrow({
      where: { staffId: sm.id, kind: "PASSWORD_RESET" },
    });
    expect(stored.expiresAt.getTime() - stored.createdAt.getTime()).toBe(RESET_TTL_MS);

    const later = new Date(Date.now() + HOUR + 1000);
    await expect(resetPassword(token, NEW_PASSWORD, later)).resolves.toEqual({ ok: false, error: "EXPIRED" });
    await expect(checkStaffLink("PASSWORD_RESET", token, later)).resolves.toEqual({
      ok: false,
      reason: "EXPIRED",
    });

    await expect(resetPassword(token, NEW_PASSWORD)).resolves.toEqual({ ok: true });
    await expect(resetPassword(token, "another-password-1")).resolves.toEqual({ ok: false, error: "USED" });
    expect((await logIn({ email: sm.email, password: TEST_PASSWORD })).ok).toBe(false);
    expect((await logIn({ email: sm.email, password: NEW_PASSWORD })).ok).toBe(true);
    expect(await readSession(live)).toBeNull(); // a reset signs out the old sessions

    // The Owner sends one from the staff list.
    await expect(sendPasswordReset(ownerActor, sm.id)).resolves.toEqual({ ok: true });
    const tokens = await linksSent(sm.email, "staff-password-reset");
    expect(tokens).toHaveLength(2);
    await expect(resetPassword(tokens[1], "third-password-1")).resolves.toEqual({ ok: true });
  });

  it("FR-ADM-002: the Staff list shows every account with its status", async (ctx) => {
    needOwner(ctx);
    const person = await invite("Listed Person");
    const list = await listStaff(ownerActor);
    expect(list.find((s) => s.id === person.id)).toMatchObject({
      name: "Listed Person",
      role: "STORE_MANAGER",
      status: "INVITED",
    });
    expect(list[0].role).toBe("OWNER");
  });
});
