import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

const valid = {
  APP_URL: "http://localhost:3000",
  ADMIN_URL: "http://localhost:3001",
  DATABASE_URL: "postgresql://x",
  PAYHERE_MODE: "sandbox",
  PAYHERE_MERCHANT_ID: "1",
  PAYHERE_MERCHANT_SECRET: "s",
  SMTP_HOST: "localhost",
  SMTP_PORT: "1025",
  EMAIL_FROM: "I-BRANDZ <a@example.com>",
  CRON_SECRET: "c",
};

describe("NFR-TECH-001 environment check at start-up", () => {
  it("accepts a complete environment and treats optional blanks as unset", () => {
    const env = parseEnv({ ...valid, NEXT_PUBLIC_GA4_ID: "", PAYHERE_NOTIFY_URL: "" });
    expect(env.SMTP_PORT).toBe(1025);
    expect(env.NEXT_PUBLIC_GA4_ID).toBeUndefined();
  });

  it("names every missing required variable", () => {
    const { CRON_SECRET: _c, PAYHERE_MERCHANT_ID: _p, ...rest } = valid;
    expect(() => parseEnv(rest)).toThrow(/CRON_SECRET/);
    expect(() => parseEnv(rest)).toThrow(/PAYHERE_MERCHANT_ID/);
  });
});
