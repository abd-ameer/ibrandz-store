import "server-only";
import { audit } from "../audit";
import { assertRole } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { db } from "../db";
import { adjustReasonLabel, isAdjustReason, type AdjustReason } from "./adjust-reasons";
import { applyStockMovement, InsufficientStockError, STOCK_REASON_DIRECTION } from "./apply-stock-movement";

// Adjust stock (FR-INV-006): staff change one variant's stock with a reason (FR-INV-002, staff reasons only).
// 01 §4: Owner and Store Manager ("stock.adjust"). The action calls requireRole("stock.adjust") first;
// this checks again. The movement and its audit row are written in one transaction (invariants 2 and 4).

export type AdjustStockInput = {
  variantId: string;
  /** From the form: checked against ADJUST_REASONS here, so a system reason is refused. */
  reason: string;
  /** Required for Other. */
  note?: string | null;
} & (
  | { /** - and + buttons: pieces added or taken off. */ change: number }
  | {
      /** A typed new number. */
      newStock: number;
      /** The stock the page showed. When it has changed meanwhile, nothing is saved. */
      expectedStock?: number;
    }
);

export type AdjustStockErrors = Partial<Record<"reason" | "note" | "stock", string>>;

export type AdjustStockResult =
  | { ok: true; productId: string; stockBefore: number; stockAfter: number }
  | { ok: false; errors: AdjustStockErrors }
  | { ok: false; error: string };

/** A refusal found inside the transaction: it rolls back and the message goes to the form. */
class Refused extends Error {
  constructor(readonly result: Extract<AdjustStockResult, { ok: false }>) {
    super("refused");
  }
}

const unchanged = { ok: false, errors: { stock: "The stock is unchanged." } } as const;

/** Checks the reason and note, and that a known change goes the reason's way. Null when it is fine. */
function checkReason(reason: string, note: string, change: number | null): AdjustStockErrors | null {
  if (!isAdjustReason(reason)) return { reason: "Choose a reason" };
  if (reason === "OTHER" && !note) return { note: "Add a note for Other" };
  const direction = STOCK_REASON_DIRECTION[reason];
  if (change !== null && change > 0 && direction === "DOWN")
    return { reason: `${adjustReasonLabel(reason)} can only take stock off.` };
  if (change !== null && change < 0 && direction === "UP")
    return { reason: `${adjustReasonLabel(reason)} can only add stock.` };
  return null;
}

/**
 * Changes one variant's stock by `change`, or to `newStock`, with a staff reason. Refused, with nothing
 * written: no or a system reason ("Choose a reason"), Other without a note, a reason that goes the other
 * way, no change, a typed number below 0, a typed number when the stock changed since `expectedStock`,
 * and a decrease below 0 (also when another change got there first).
 */
export async function adjustStock(actor: SessionStaff, input: AdjustStockInput): Promise<AdjustStockResult> {
  await assertRole(actor, "stock.adjust");
  const note = input.note?.trim() ?? "";
  const byChange = "change" in input;
  const asked = byChange ? input.change : input.newStock;
  if (!Number.isSafeInteger(asked)) return { ok: false, errors: { stock: "Enter a whole number." } };
  if (!byChange && asked < 0) return { ok: false, errors: { stock: "Stock cannot go below 0." } };
  if (byChange && asked === 0) return unchanged;

  const reasonErrors = checkReason(input.reason, note, byChange ? asked : null);
  if (reasonErrors) return { ok: false, errors: reasonErrors };
  const reason = input.reason as AdjustReason; // checked by checkReason()

  const variant = await db.variant.findUnique({
    where: { id: input.variantId },
    select: { productId: true },
  });
  if (!variant) return { ok: false, error: "This variant was not found." };

  try {
    return await db.$transaction(async (tx) => {
      let change = asked;
      if (!byChange) {
        // Lock the row so the number typed is measured against the stock it replaces.
        const [row] = await tx.$queryRaw<{ stock: number }[]>`
          SELECT "stock" FROM "Variant" WHERE "id" = ${input.variantId} FOR UPDATE`;
        const current = Number(row.stock);
        if (input.expectedStock !== undefined && input.expectedStock !== current) {
          throw new Refused({
            ok: false,
            error: `The stock changed to ${current} while you were editing. Check it and save again.`,
          });
        }
        change = asked - current;
        if (change === 0) throw new Refused(unchanged);
        const errors = checkReason(reason, note, change);
        if (errors) throw new Refused({ ok: false, errors });
      }

      const moved = await applyStockMovement(tx, {
        variantId: input.variantId,
        change,
        reason,
        staffId: actor.staffId,
        note: note || null,
      });
      await audit(tx, {
        staffId: actor.staffId,
        action: "stock.adjust",
        entityType: "Variant",
        entityId: input.variantId,
        before: { stock: moved.stockBefore },
        after: {
          stock: moved.stockAfter,
          change,
          reason,
          note: note || null,
          movementId: moved.movementId,
        },
      });
      return {
        ok: true,
        productId: variant.productId,
        stockBefore: moved.stockBefore,
        stockAfter: moved.stockAfter,
      } as const;
    });
  } catch (err) {
    if (err instanceof Refused) return err.result;
    if (err instanceof InsufficientStockError) {
      return { ok: false, error: `Stock cannot go below 0. There are ${err.available} in stock.` };
    }
    throw err;
  }
}
