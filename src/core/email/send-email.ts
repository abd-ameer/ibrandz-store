import "server-only";
import { db } from "../db";
import { smtpTransport, type EmailTransport } from "./transport";

// Outbox (FR-ORD-008): each email is saved first, then sent. `dedupeKey` stops it going twice.

export type EmailInput = {
  dedupeKey: string; // e.g. "order-confirmation:IB-100001"
  kind: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  orderId?: string;
};

export const MAX_ATTEMPTS = 5;
const MINUTE = 60_000;
const BACKOFF = [1, 5, 30, 120].map((m) => m * MINUTE); // wait after failure 1, 2, 3, 4
// While one sender has a row, `nextAttempt` is this far ahead so no other run picks it up.
const LEASE = 5 * MINUTE;
const BATCH = 50;

type Claimed = {
  id: string;
  kind: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  attempts: number;
};

/**
 * Saves the email and tries to send it once. A repeated `dedupeKey` does nothing.
 * Never throws: a failed send stays queued for retryEmails().
 * Call it after your transaction has committed, not inside it.
 */
export async function sendEmail(
  input: EmailInput,
  transport: EmailTransport = smtpTransport(),
): Promise<void> {
  try {
    const [created] = await db.emailMessage.createManyAndReturn({
      data: [{ ...input, nextAttempt: new Date(Date.now() + LEASE) }],
      skipDuplicates: true,
    });
    if (created) await deliver(created, transport, new Date());
  } catch (error) {
    console.error(`[email] could not queue or record "${input.dedupeKey}"`, error);
  }
}

/** Resends the queued emails that are due. Safe to run twice at once. */
export async function retryEmails(
  options: { now?: Date; transport?: EmailTransport; keyPrefix?: string } = {},
): Promise<{ sent: number; failed: number }> {
  const { transport = smtpTransport(), keyPrefix } = options;
  const clock = () => options.now ?? new Date();
  const due = await db.emailMessage.findMany({
    where: {
      status: "QUEUED",
      nextAttempt: { lte: clock() },
      ...(keyPrefix && { dedupeKey: { startsWith: keyPrefix } }),
    },
    orderBy: { nextAttempt: "asc" },
    take: BATCH,
  });

  const result = { sent: 0, failed: 0 };
  for (const row of due) {
    const claim = await db.emailMessage.updateMany({
      where: { id: row.id, status: "QUEUED", nextAttempt: row.nextAttempt },
      data: { nextAttempt: new Date(clock().getTime() + LEASE) },
    });
    if (claim.count === 0) continue; // another run has it
    if (await deliver(row, transport, clock())) result.sent++;
    else result.failed++;
  }
  return result;
}

async function deliver(row: Claimed, transport: EmailTransport, now: Date): Promise<boolean> {
  const attempts = row.attempts + 1;
  try {
    await transport.send({ to: row.to, subject: row.subject, html: row.html, text: row.text });
  } catch (error) {
    const giveUp = attempts >= MAX_ATTEMPTS;
    await db.emailMessage.update({
      where: { id: row.id },
      data: {
        attempts,
        lastError: error instanceof Error ? error.message : String(error),
        status: giveUp ? "FAILED" : "QUEUED",
        ...(!giveUp && { nextAttempt: new Date(now.getTime() + BACKOFF[attempts - 1]) }),
      },
    });
    // No address in the log; the reason is in the row's lastError.
    console.error(
      `[email] ${giveUp ? "gave up on" : "will retry"} ${row.kind} ${row.id} after ${attempts} of ${MAX_ATTEMPTS} tries`,
    );
    return false;
  }
  await db.emailMessage.update({
    where: { id: row.id },
    data: { attempts, status: "SENT", sentAt: now, lastError: null },
  });
  return true;
}
