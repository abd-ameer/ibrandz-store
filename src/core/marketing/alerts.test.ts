import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAlert } from "./alerts";
import { alertSavedMessage } from "./alert-messages";
import { normaliseEmail } from "./email-address";
import { deleteTestAlerts } from "../test/alert";
import { createTestProduct, deleteTestProducts, type TestProduct } from "../test/product";
import { testDb } from "../test/staff";
import { clearRateLimit, deleteTestSubscribers } from "../test/subscriber";

// FR-MKT-001, FR-MKT-017, FR-MKT-006, DEC-186 on the real Postgres.

const emails: string[] = [];
const ips: string[] = [];
const tag = () => randomBytes(4).toString("hex");
const newEmail = () => {
  const email = `test-${tag()}@Example.com`;
  emails.push(email);
  return email;
};
const newIp = () => {
  const value = `198.51.100.${Math.floor(Math.random() * 250)}-${tag()}`;
  ips.push(value);
  return value;
};

let product: TestProduct;
let blackM: string;
let whiteL: string;

beforeAll(async () => {
  product = await createTestProduct({ sizes: ["M", "L"], colours: ["Black", "White"] });
  blackM = product.variants.find((v) => v.colour === "Black" && v.size === "M")!.id;
  whiteL = product.variants.find((v) => v.colour === "White" && v.size === "L")!.id;
  await testDb().product.update({
    where: { id: product.id },
    data: { status: "PUBLISHED", publishedAt: new Date() },
  });
});
afterAll(async () => {
  await deleteTestAlerts(emails);
  await deleteTestSubscribers(emails);
  await deleteTestProducts([product.id]);
  for (const ip of ips) await clearRateLimit("back-in-stock", ip);
});

const alertsOf = (email: string) =>
  testDb().alert.findMany({ where: { emailLower: normaliseEmail(email) } });
const subscriberOf = (email: string) =>
  testDb().subscriber.findUnique({
    where: { emailLower: normaliseEmail(email) },
    include: { events: true },
  });
const emailsSentTo = (email: string) =>
  testDb().emailMessage.count({ where: { to: { equals: email, mode: "insensitive" } } });

describe("createAlert", () => {
  it("FR-MKT-001 FR-MKT-017 unticked: the alert is saved for that exact variant, no Subscriber, no email", async () => {
    const email = newEmail();
    const result = await createAlert({ email, variantId: blackM, joinNewsletter: false, ip: newIp() });
    expect(result).toEqual({ ok: true, label: "Black / M" });
    expect(alertSavedMessage("Black / M")).toBe("We'll email you when Black / M is back.");

    const alerts = await alertsOf(email);
    expect(alerts).toHaveLength(1);
    // FR-MKT-017: email as entered, variant, created time, status Active, not closed.
    expect(alerts[0]).toMatchObject({ email, variantId: blackM, status: "ACTIVE", closedAt: null });
    expect(alerts[0]!.createdAt).toBeInstanceOf(Date);
    expect(await subscriberOf(email)).toBeNull();
    expect(await emailsSentTo(email)).toBe(0);
  });

  it("FR-MKT-001 ticked: the alert is saved and the email is Subscribed with source Back-in-stock form", async () => {
    const email = newEmail();
    await createAlert({ email, variantId: whiteL, joinNewsletter: true, ip: newIp() });

    expect(await alertsOf(email)).toHaveLength(1);
    const subscriber = await subscriberOf(email);
    expect(subscriber?.status).toBe("SUBSCRIBED");
    expect(subscriber?.events).toHaveLength(1);
    expect(subscriber!.events[0]).toMatchObject({
      action: "SUBSCRIBED",
      source: "BACK_IN_STOCK_FORM",
      sourceRef: `${product.name}, White / L`,
    });
    expect(await emailsSentTo(email)).toBe(0);
  });

  it("FR-MKT-001 the same email and variant twice gives one live alert and the same answer", async () => {
    const email = newEmail();
    const ip = newIp();
    const first = await createAlert({ email, variantId: blackM, joinNewsletter: false, ip });
    const second = await createAlert({ email: email.toUpperCase(), variantId: blackM, joinNewsletter: false, ip });
    expect(second).toEqual(first);
    expect(await alertsOf(email)).toHaveLength(1);

    // Another variant of the same product is its own alert.
    await createAlert({ email, variantId: whiteL, joinNewsletter: false, ip });
    expect(await alertsOf(email)).toHaveLength(2);
  });

  it("FR-MKT-001 two sign-ups at once for the same email and variant give one alert", async () => {
    const email = newEmail();
    const ip = newIp();
    await Promise.all(
      Array.from({ length: 4 }, () => createAlert({ email, variantId: blackM, joinNewsletter: false, ip })),
    );
    expect(await alertsOf(email)).toHaveLength(1);
  });

  it("FR-MKT-001 rule 4: ticking for an already Subscribed email changes nothing", async () => {
    const email = newEmail();
    await createAlert({ email, variantId: blackM, joinNewsletter: true, ip: newIp() });
    await createAlert({ email, variantId: whiteL, joinNewsletter: true, ip: newIp() });
    expect((await subscriberOf(email))?.events).toHaveLength(1);
  });

  it("FR-MKT-001 DEC-108: an Unsubscribed email is subscribed again only when ticked", async () => {
    const email = newEmail();
    await createAlert({ email, variantId: blackM, joinNewsletter: true, ip: newIp() });
    await testDb().subscriber.update({
      where: { emailLower: normaliseEmail(email) },
      data: { status: "UNSUBSCRIBED" },
    });

    await createAlert({ email, variantId: whiteL, joinNewsletter: false, ip: newIp() });
    expect((await subscriberOf(email))?.status).toBe("UNSUBSCRIBED");

    await createAlert({ email, variantId: blackM, joinNewsletter: true, ip: newIp() });
    const again = await subscriberOf(email);
    expect(again?.status).toBe("SUBSCRIBED");
    expect(again?.events).toHaveLength(2);
  });

  it("FR-MKT-001 the 11th sign-up from one IP within an hour is refused and saves nothing", async () => {
    const ip = newIp();
    for (let i = 0; i < 10; i++) {
      const result = await createAlert({ email: newEmail(), variantId: blackM, joinNewsletter: false, ip });
      expect(result.ok).toBe(true);
    }
    const email = newEmail();
    const refused = await createAlert({ email, variantId: blackM, joinNewsletter: true, ip });
    expect(refused).toEqual({ ok: false, reason: "limited" });
    expect(await alertsOf(email)).toHaveLength(0);
    expect(await subscriberOf(email)).toBeNull();
    // Another device is not affected.
    const other = await createAlert({ email: newEmail(), variantId: blackM, joinNewsletter: false, ip: newIp() });
    expect(other.ok).toBe(true);
  });

  it("FR-MKT-001 an invalid email is refused", async () => {
    const result = await createAlert({ email: "nope", variantId: blackM, joinNewsletter: false, ip: newIp() });
    expect(result).toEqual({ ok: false, reason: "invalid" });
  });

  it("FR-MKT-001 FR-CAT-006 FR-CAT-011 a switched-off variant, a Draft product or an unknown variant is refused", async () => {
    const email = newEmail();
    const ip = newIp();
    await testDb().variant.update({ where: { id: whiteL }, data: { enabled: false } });
    expect(await createAlert({ email, variantId: whiteL, joinNewsletter: true, ip })).toEqual({
      ok: false,
      reason: "unavailable",
    });
    await testDb().variant.update({ where: { id: whiteL }, data: { enabled: true } });

    await testDb().product.update({ where: { id: product.id }, data: { status: "DRAFT" } });
    expect(await createAlert({ email, variantId: blackM, joinNewsletter: true, ip })).toEqual({
      ok: false,
      reason: "unavailable",
    });
    await testDb().product.update({ where: { id: product.id }, data: { status: "PUBLISHED" } });

    expect(await createAlert({ email, variantId: "no-such-variant", joinNewsletter: true, ip })).toEqual({
      ok: false,
      reason: "unavailable",
    });
    expect(await alertsOf(email)).toHaveLength(0);
    expect(await subscriberOf(email)).toBeNull();
  });
});
