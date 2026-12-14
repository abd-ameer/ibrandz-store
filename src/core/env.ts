import { z } from "zod";

// Every environment variable the app reads, checked once at start-up (src/instrumentation.ts).
// Server code imports `env` from here instead of reading process.env directly.

const optional = z
  .string()
  .optional()
  .transform((v) => (v === "" ? undefined : v));

const required = z.string().min(1, "is required");

export const envSchema = z.object({
  APP_URL: z.url(), // the site; the admin is APP_URL/admin
  DATABASE_URL: required,

  PAYHERE_MODE: z.enum(["sandbox", "live"]),
  PAYHERE_MERCHANT_ID: required,
  PAYHERE_MERCHANT_SECRET: required,
  PAYHERE_NOTIFY_URL: optional, // tunnel URL in development

  SMTP_HOST: required,
  SMTP_PORT: z.coerce.number().int().positive(),
  SMTP_USER: optional,
  SMTP_PASSWORD: optional,
  EMAIL_FROM: required,

  CRON_SECRET: required,

  // Photos (NFR-STOR-001). Without CLOUDINARY_URL they are saved on local disk (tests and CI only).
  CLOUDINARY_URL: optional.refine(
    (v) => v === undefined || /^cloudinary:\/\/[^:@/]+:[^:@/]+@[^:@/]+$/.test(v),
    "must look like cloudinary://<api_key>:<api_secret>@<cloud_name>",
  ),
  // Every upload goes under this folder, so development and live photos stay apart.
  CLOUDINARY_FOLDER: optional
    .transform((v) => v ?? "ibrandz/dev")
    .pipe(z.string().regex(/^[A-Za-z0-9_-]+(\/[A-Za-z0-9_-]+)*$/, "letters, numbers, - and _, split by /")),

  SEED_OWNER_EMAIL: optional, // only the seed script needs these
  SEED_OWNER_NAME: optional,

  NEXT_PUBLIC_GA4_ID: optional, // P9 (CR-011, OQ-034)
  NEXT_PUBLIC_META_PIXEL_ID: optional,
  SHOP_WHATSAPP_NUMBER: optional, // OQ-058
});

export type Env = z.infer<typeof envSchema>;

/** Parses the given variables. Throws one clear error listing every missing or invalid name. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`);
    throw new Error(
      `Missing or invalid environment variables (copy .env.example to .env.local and fill them in):\n${lines.join("\n")}`,
    );
  }
  return result.data;
}

let cached: Env | undefined;

/** The checked environment. Parsed on first use; start-up parses it early so the app fails fast. */
export function env(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
