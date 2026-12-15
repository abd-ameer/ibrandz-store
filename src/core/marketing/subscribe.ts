import type { Prisma } from "../generated/prisma/client";
import type { ConsentSource } from "../generated/prisma/enums";
import { normaliseEmail } from "./email-address";

// FR-MKT-006, DEC-108. The one way onto the email list: the footer (FR-MKT-007) today, the back-in-stock
// form (p3a-07) and P5 sign-up points later. No email is sent (DEC-107).
export type SubscribeInput = { email: string; source: ConsentSource; sourceRef?: string };
export type SubscribeResult = { changed: boolean };

/**
 * One Subscriber per lower-case email. A new or Unsubscribed email becomes Subscribed and gets a
 * SUBSCRIBED ConsentEvent (source, time). An already Subscribed email changes nothing, no new event.
 * Run inside the caller's `db.$transaction`. The caller checks the address is valid first.
 * `changed` is for the caller's own use: the footer answer never shows it (FR-MKT-007).
 */
export async function subscribe(
  tx: Prisma.TransactionClient,
  { email, source, sourceRef }: SubscribeInput,
): Promise<SubscribeResult> {
  const emailLower = normaliseEmail(email);
  const event = { action: "SUBSCRIBED", source, sourceRef: sourceRef ?? null } as const;

  // Insert-or-ignore on the unique emailLower so two sign-ups at once cannot both create the row.
  await tx.subscriber.createMany({
    data: { email: email.trim(), emailLower, status: "UNSUBSCRIBED" },
    skipDuplicates: true,
  });
  // Conditional update: only the call that flips the row to SUBSCRIBED writes the consent event.
  const flipped = await tx.subscriber.updateManyAndReturn({
    where: { emailLower, status: "UNSUBSCRIBED" },
    data: { status: "SUBSCRIBED" },
    select: { id: true },
  });
  if (flipped.length === 0) return { changed: false };

  await tx.consentEvent.create({ data: { subscriberId: flipped[0].id, ...event } });
  return { changed: true };
}
