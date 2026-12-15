import "server-only";
import { OPTIONS_FOR_LABELS, labelVariants } from "../stock/product-stock";
import { db } from "../db";
import { checkRateLimit } from "../rate-limit";
import { isValidEmail, normaliseEmail } from "./email-address";
import type { AlertRefusal } from "./alert-messages";
import { subscribe } from "./subscribe";

// FR-MKT-001, FR-MKT-017, FR-MKT-006, DEC-186. Saving a back-in-stock alert is all this does: nothing is sent
// (sending is P9, CR-011) and no confirmation email goes out (DEC-107).
export const ALERT_SIGN_UP_LIMIT = { max: 10, windowMinutes: 60 } as const;

export type CreateAlertInput = {
  email: string;
  variantId: string;
  /** The ticked "Also send me new drops and arrivals" box. Never assumed (DEC-096). */
  joinNewsletter: boolean;
  ip: string | null;
};

/** `label` is "Black / M", for the answer on screen. The answer is the same for a new and an existing alert. */
export type CreateAlertResult = { ok: true; label: string } | { ok: false; reason: AlertRefusal };

export async function createAlert({
  email,
  variantId,
  joinNewsletter,
  ip,
}: CreateAlertInput): Promise<CreateAlertResult> {
  if (!isValidEmail(email)) return { ok: false, reason: "invalid" };

  // FR-CAT-006, FR-CAT-011: only a switched-on variant of a Published product.
  const variant = await db.variant.findFirst({
    where: { id: variantId, enabled: true, product: { status: "PUBLISHED" } },
    select: {
      id: true,
      sku: true,
      optionValues: { select: { optionValueId: true } },
      product: { select: { name: true, options: OPTIONS_FOR_LABELS } },
    },
  });
  if (!variant) return { ok: false, reason: "unavailable" };

  const { allowed } = await checkRateLimit("back-in-stock", ip, ALERT_SIGN_UP_LIMIT);
  if (!allowed) return { ok: false, reason: "limited" };

  const label = labelVariants(variant.product.options, [variant])[0]!.label;
  const trimmed = email.trim();
  const emailLower = normaliseEmail(trimmed);

  await db.$transaction(async (tx) => {
    // Rule 5: a second live alert for the same email and variant is not created. The partial unique index
    // ("Alert_one_live_per_email_variant") turns the repeat into a skipped insert, even for two at once.
    await tx.alert.createMany({
      data: { email: trimmed, emailLower, variantId: variant.id },
      skipDuplicates: true,
    });
    // Rules 2 to 4: only a ticked box subscribes, with the product, colour and size as the source note.
    if (joinNewsletter) {
      await subscribe(tx, {
        email: trimmed,
        source: "BACK_IN_STOCK_FORM",
        sourceRef: `${variant.product.name}, ${label}`,
      });
    }
  });
  return { ok: true, label };
}
