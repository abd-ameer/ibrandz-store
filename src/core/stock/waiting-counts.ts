import "server-only";
import { db } from "../db";
import type { AlertStatus } from "../generated/prisma/enums";

// FR-MKT-005 (DEC-100): how many people wait for each variant to come back. Counts only: this never
// reads, returns or sends an email address. Reused by the low-stock lists (p3b-03) and the work page (P7).
// 01 §4: both roles ("stock.alertCounts"). Callers check it (requireRole() or assertRole()) before calling.

/** Alerts still waiting: not sent, expired or stopped. DUE is in the P9 grouping window, still unsent. */
export const WAITING_STATUSES = ["ACTIVE", "DUE"] as const satisfies readonly AlertStatus[];

/** The number of waiting alerts per variant id. A variant with none is missing from the map. */
export async function waitingCounts(variantIds: readonly string[]): Promise<Map<string, number>> {
  if (variantIds.length === 0) return new Map();
  const rows = await db.alert.groupBy({
    by: ["variantId"],
    where: { variantId: { in: [...variantIds] }, status: { in: [...WAITING_STATUSES] } },
    _count: { _all: true },
  });
  return new Map(rows.map((r) => [r.variantId, r._count._all]));
}
