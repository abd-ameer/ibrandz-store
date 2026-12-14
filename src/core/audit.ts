import "server-only";
import type { Prisma } from "./generated/prisma/client";
import type { AuditOutcome } from "./generated/prisma/enums";

// FR-ROL-002: who changed what and when. The only code that writes AuditLog.
// Pass the transaction that makes the change, so the change and its record commit or roll back together.

export type AuditEntry = {
  staffId: string | null; // null = the system (cron, PayHere notification)
  action: string; // e.g. "price.change", "credit.void", "subscriber.export"
  entityType: string; // e.g. "Product", "Order", "CreditCode"
  entityId?: string | null;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  outcome?: AuditOutcome; // default OK; DENIED is written by requireRole() (FR-ROL-001)
};

/** Writes one AuditLog row inside the caller's transaction. */
export async function audit(tx: Prisma.TransactionClient, entry: AuditEntry): Promise<void> {
  await tx.auditLog.create({
    data: {
      staffId: entry.staffId,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId ?? null,
      before: entry.before,
      after: entry.after,
      outcome: entry.outcome ?? "OK",
    },
  });
}
