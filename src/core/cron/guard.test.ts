import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/cron/retry-emails/route";
import { db } from "../db";
import { env } from "../env";
import { withCronSecret } from "./guard";

const KEY = `test-cron-${randomUUID()}`;
const call = (authorization?: string) =>
  new Request("http://localhost:3000/api/cron/retry-emails", {
    method: "POST",
    headers: authorization === undefined ? {} : { authorization },
  });
const wrong = () => [
  undefined,
  "",
  "Bearer ",
  "Bearer wrong",
  env().CRON_SECRET,
  `Basic ${env().CRON_SECRET}`,
  `Bearer ${env().CRON_SECRET}x`,
];

afterAll(async () => {
  await db.emailMessage.deleteMany({ where: { dedupeKey: KEY } });
  await db.$disconnect();
});

describe("NFR-TECH-001 cron guard", () => {
  it("NFR-TECH-001: a missing or wrong secret gets 401 and the job does not run", async () => {
    const job = vi.fn(() => new Response("ran"));
    for (const header of wrong()) {
      expect((await withCronSecret(job)(call(header))).status).toBe(401);
    }
    expect(job).not.toHaveBeenCalled();
  });

  it("NFR-TECH-001: the right secret runs the job", async () => {
    const job = vi.fn(() => new Response("ran"));
    const res = await withCronSecret(job)(call(`Bearer ${env().CRON_SECRET}`));
    expect(res.status).toBe(200);
    expect(job).toHaveBeenCalledTimes(1);
  });

  it("NFR-TECH-001: /api/cron/retry-emails refuses without the secret and sends with it (FR-ORD-008)", async () => {
    await db.emailMessage.create({
      data: {
        dedupeKey: KEY,
        kind: "test",
        to: `${KEY}@example.com`,
        subject: "Test email",
        html: "<p>Hello</p>",
        text: "Hello",
        nextAttempt: new Date(Date.now() - 60_000),
      },
    });
    const saved = () => db.emailMessage.findUniqueOrThrow({ where: { dedupeKey: KEY } });

    for (const header of wrong()) expect((await POST(call(header))).status).toBe(401);
    expect(await saved()).toMatchObject({ status: "QUEUED", attempts: 0 });

    expect((await POST(call(`Bearer ${env().CRON_SECRET}`))).status).toBe(200);
    expect(await saved()).toMatchObject({ status: "SENT", attempts: 1 });
  });
});
