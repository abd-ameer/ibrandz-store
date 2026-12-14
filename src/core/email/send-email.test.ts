import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "../db";
import { MAX_ATTEMPTS, retryEmails, sendEmail } from "./send-email";
import type { EmailTransport } from "./transport";

// Real Postgres and Mailpit (docker compose). Every row made here starts with RUN, and every
// retryEmails() call is limited to it, so other queued emails are never touched.
const RUN = `test-email-${randomUUID()}`;
const DAY = 24 * 60 * 60 * 1000;
const inDays = (n: number) => new Date(Date.now() + n * DAY);

function email(name: string) {
  return {
    dedupeKey: `${RUN}-${name}`,
    kind: "test",
    to: `${name}-${RUN}@example.com`,
    subject: "Test email",
    html: "<p>Hello</p>",
    text: "Hello",
  };
}

const working = () => ({ send: vi.fn<EmailTransport["send"]>(async () => {}) });
const broken = () => ({
  send: vi.fn<EmailTransport["send"]>(async () => {
    throw new Error("SMTP is down");
  }),
});
const row = (name: string) => db.emailMessage.findUniqueOrThrow({ where: { dedupeKey: `${RUN}-${name}` } });
const retry = (name: string, transport: EmailTransport, now: Date) =>
  retryEmails({ transport, now, keyPrefix: `${RUN}-${name}` });

async function inMailpit(to: string): Promise<number> {
  const res = await fetch(`http://localhost:8025/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`);
  return ((await res.json()) as { messages_count: number }).messages_count;
}

afterAll(async () => {
  vi.restoreAllMocks();
  await db.emailMessage.deleteMany({ where: { dedupeKey: { startsWith: RUN } } });
  await db.$disconnect();
});

describe("FR-ORD-008 email outbox", () => {
  it("FR-ORD-008: the same dedupeKey twice stores and sends one email (SMTP to Mailpit)", async () => {
    const input = email("twice");
    await sendEmail(input);
    await sendEmail(input);

    expect(await db.emailMessage.count({ where: { dedupeKey: input.dedupeKey } })).toBe(1);
    expect(await inMailpit(input.to)).toBe(1);
    const saved = await row("twice");
    expect(saved).toMatchObject({ status: "SENT", attempts: 1, lastError: null });
    expect(saved.sentAt).not.toBeNull();
  });

  it("FR-ORD-008: the same dedupeKey at the same moment sends one email", async () => {
    const transport = working();
    await Promise.all(Array.from({ length: 5 }, () => sendEmail(email("race"), transport)));
    expect(transport.send).toHaveBeenCalledTimes(1);
  });

  it("FR-ORD-008: a transport failure does not reach the caller; the row stays queued and is sent later", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const before = Date.now();
    await expect(sendEmail(email("later"), broken())).resolves.toBeUndefined();

    const queued = await row("later");
    expect(queued).toMatchObject({ status: "QUEUED", attempts: 1, lastError: "SMTP is down" });
    expect(queued.nextAttempt.getTime()).toBeGreaterThan(before);

    const transport = working();
    await retry("later", transport, new Date()); // not due yet
    expect(transport.send).not.toHaveBeenCalled();

    await retry("later", transport, inDays(1));
    expect(transport.send).toHaveBeenCalledTimes(1);
    expect(await row("later")).toMatchObject({ status: "SENT", attempts: 2, lastError: null });
  });

  it("FR-ORD-008: after 5 failures it stops and is marked failed and logged", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const transport = broken();
    await sendEmail(email("giveup"), transport);
    for (let day = 1; day < MAX_ATTEMPTS; day++) await retry("giveup", transport, inDays(day));

    expect(MAX_ATTEMPTS).toBe(5);
    expect(await row("giveup")).toMatchObject({ status: "FAILED", attempts: 5, lastError: "SMTP is down" });
    expect(log).toHaveBeenCalledWith(expect.stringContaining("gave up"));

    await retry("giveup", transport, inDays(30));
    expect(transport.send).toHaveBeenCalledTimes(5);
  });

  it("FR-ORD-008: two retry runs at once send a queued email once", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await sendEmail(email("overlap"), broken());
    const transport = working();
    const now = inDays(1);
    await Promise.all([retry("overlap", transport, now), retry("overlap", transport, now)]);
    expect(transport.send).toHaveBeenCalledTimes(1);
  });

  it("FR-ORD-008: a row that cannot be saved is logged, never thrown", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const transport = working();
    await expect(
      sendEmail({ ...email("noorder"), orderId: "no-such-order" }, transport),
    ).resolves.toBeUndefined();
    expect(transport.send).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalled();
  });
});
