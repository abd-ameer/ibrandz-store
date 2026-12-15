import { randomBytes } from "node:crypto";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { hashToken } from "../auth/tokens";
import { checkRateLimit } from "../rate-limit";
import { clearRateLimit, deleteTestSubscribers } from "../test/subscriber";
import { testDb } from "../test/staff";
import { isValidEmail, normaliseEmail } from "./email-address";
import { FOOTER_SIGN_UP_LIMIT, footerSignUp } from "./footer-sign-up";
import { subscribe } from "./subscribe";

// FR-MKT-007, FR-MKT-006, DEC-108, DEC-186 on the real Postgres.

const emails: string[] = [];
const tag = () => randomBytes(4).toString("hex");
const newEmail = () => {
  const email = `test-${tag()}@Example.com`;
  emails.push(email);
  return email;
};
const ip = () => `203.0.113.${Math.floor(Math.random() * 250)}-${tag()}`;
const ips: string[] = [];
const newIp = () => {
  const value = ip();
  ips.push(value);
  return value;
};

const find = (email: string) =>
  testDb().subscriber.findUnique({
    where: { emailLower: normaliseEmail(email) },
    include: { events: { orderBy: { createdAt: "asc" } } },
  });
const join = (email: string, source: "FOOTER" | "BACK_IN_STOCK_FORM" = "FOOTER") =>
  testDb().$transaction((tx) => subscribe(tx, { email, source }));

afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  await deleteTestSubscribers(emails);
  for (const value of ips) await clearRateLimit("footer-signup", value);
});

describe("email check", () => {
  it("FR-MKT-006 email case and spaces are ignored", () => {
    expect(normaliseEmail("  Ann@Example.COM ")).toBe("ann@example.com");
  });
  it("FR-MKT-007 accepts a plain address and refuses shapes that cannot be one", () => {
    expect(isValidEmail("ann@example.com")).toBe(true);
    for (const bad of [
      "",
      "ann",
      "ann@",
      "@example.com",
      "ann@example",
      "a nn@example.com",
      "a@b@c.com",
      "ann@.com",
    ]) {
      expect(isValidEmail(bad), bad).toBe(false);
    }
  });
});

describe("footer sign-up", () => {
  it("FR-MKT-007 a valid email becomes Subscribed with source Footer sign-up and no email is sent", async () => {
    const email = newEmail();
    expect(await footerSignUp(`  ${email} `, newIp())).toEqual({ ok: true });

    const row = await find(email);
    expect(row?.status).toBe("SUBSCRIBED");
    expect(row?.events.map((e) => [e.action, e.source])).toEqual([["SUBSCRIBED", "FOOTER"]]);
    expect(
      await testDb().emailMessage.count({
        where: { to: { equals: normaliseEmail(email), mode: "insensitive" } },
      }),
    ).toBe(0);
  });

  it("FR-MKT-007 an already Subscribed email gets the same answer and no new consent event", async () => {
    const email = newEmail();
    const address = newIp();
    const first = await footerSignUp(email, address);
    const second = await footerSignUp(email, address);
    expect(second).toEqual(first);
    expect((await find(email))?.events).toHaveLength(1);
  });

  it("FR-MKT-007 an invalid email is refused as invalid, writes nothing and uses no limit", async () => {
    const address = newIp();
    expect(await footerSignUp("not-an-email", address)).toEqual({ ok: false, reason: "invalid" });
    expect(await testDb().rateLimitHit.count({ where: { keyHash: hashToken(address) } })).toBe(0);
    for (let i = 0; i < 10; i++) expect((await footerSignUp(newEmail(), address)).ok).toBe(true);
  });

  it("FR-MKT-007 the 11th sign-up from one IP within an hour is refused, another IP is not", async () => {
    const address = newIp();
    for (let i = 0; i < 10; i++) expect(await footerSignUp(newEmail(), address)).toEqual({ ok: true });

    const late = newEmail();
    expect(await footerSignUp(late, address)).toEqual({ ok: false, reason: "limited" });
    expect(await find(late)).toBeNull();
    expect((await footerSignUp(newEmail(), newIp())).ok).toBe(true);
  });

  it("FR-MKT-007 ten sign-ups at the same moment from one IP: exactly 10 get in", async () => {
    const address = newIp();
    const results = await Promise.all(Array.from({ length: 14 }, () => footerSignUp(newEmail(), address)));
    expect(results.filter((r) => r.ok)).toHaveLength(10);
  });
});

describe("consent record", () => {
  it("FR-MKT-006 an Unsubscribed email signing up again becomes Subscribed with a second event; case is ignored", async () => {
    const email = newEmail();
    await join(email);
    await testDb().subscriber.update({
      where: { emailLower: normaliseEmail(email) },
      data: { status: "UNSUBSCRIBED" },
    });
    const subscriber = await find(email);
    await testDb().consentEvent.create({
      data: { subscriberId: subscriber!.id, action: "UNSUBSCRIBED", source: "UNSUBSCRIBE_LINK" },
    });

    expect(await join(email.toUpperCase())).toEqual({ changed: true });
    const row = await find(email);
    expect(row?.status).toBe("SUBSCRIBED");
    expect(row?.events.map((e) => e.action)).toEqual(["SUBSCRIBED", "UNSUBSCRIBED", "SUBSCRIBED"]);
    expect(await testDb().subscriber.count({ where: { emailLower: normaliseEmail(email) } })).toBe(1);
  });

  it("FR-MKT-006 the same email at the same moment makes one record and one event", async () => {
    const email = newEmail();
    await Promise.all(Array.from({ length: 6 }, () => join(email)));
    expect((await find(email))?.events).toHaveLength(1);
  });

  it("FR-MKT-006 the sign-up point is saved with the event", async () => {
    const email = newEmail();
    await testDb().$transaction((tx) =>
      subscribe(tx, { email, source: "BACK_IN_STOCK_FORM", sourceRef: "Oxford Shirt, Black / M" }),
    );
    expect((await find(email))?.events[0]).toMatchObject({
      source: "BACK_IN_STOCK_FORM",
      sourceRef: "Oxford Shirt, Black / M",
    });
  });
});

describe("rate limit", () => {
  it("DEC-186 the IP is stored only as a hash", async () => {
    const address = newIp();
    await checkRateLimit("footer-signup", address, FOOTER_SIGN_UP_LIMIT);
    const rows = await testDb().rateLimitHit.findMany({ where: { keyHash: hashToken(address) } });
    expect(rows).toHaveLength(1);
    expect(rows[0].keyHash).not.toContain(address);
  });

  it("DEC-186 hits older than 24 hours are deleted during a check; older than the window do not count", async () => {
    const address = newIp();
    const db = testDb();
    const hash = hashToken(address);
    const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000);
    await db.rateLimitHit.createMany({
      data: [
        { bucket: "footer-signup", keyHash: hash, createdAt: ago(25 * 60) },
        ...Array.from({ length: 10 }, () => ({ bucket: "footer-signup", keyHash: hash, createdAt: ago(90) })),
      ],
    });
    expect((await checkRateLimit("footer-signup", address, FOOTER_SIGN_UP_LIMIT)).allowed).toBe(true);
    const left = await db.rateLimitHit.findMany({ where: { keyHash: hash } });
    expect(left).toHaveLength(11); // the 25 h old row is gone; the 90 min old ones stay for 24 h
  });

  it("DEC-186 with no IP the limit is skipped and a warning logged, nothing is stored", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const before = await testDb().rateLimitHit.count();
    for (let i = 0; i < 12; i++)
      expect((await checkRateLimit("footer-signup", null, FOOTER_SIGN_UP_LIMIT)).allowed).toBe(true);
    expect(warn).toHaveBeenCalled();
    expect(await testDb().rateLimitHit.count()).toBe(before);
  });

  it("DEC-186 the buckets count separately", async () => {
    const address = newIp();
    for (let i = 0; i < 10; i++) await checkRateLimit("footer-signup", address, FOOTER_SIGN_UP_LIMIT);
    expect((await checkRateLimit("back-in-stock", address, FOOTER_SIGN_UP_LIMIT)).allowed).toBe(true);
    await clearRateLimit("back-in-stock", address);
  });
});
