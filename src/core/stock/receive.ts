import "server-only";
import { audit } from "../audit";
import { assertRole } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { db } from "../db";
import { applyStockMovement } from "./apply-stock-movement";
import { variantNames } from "./stock-grid";

// Receive stock (FR-INV-007, 08 §4): a delivery across any number of products, saved with one button. One Save
// writes, in one transaction, one StockReceipt, one NEW_STOCK movement per line through applyStockMovement()
// (each carrying the receipt ID, FR-INV-002 "Link") and one audit row. Both roles: 01 §4 groups Receive with
// Adjust ("stock.adjust"); the action calls requireRole() first and this checks again. Adding stock has no cap.
// Not here: the optional note for the whole receipt (Proposed, not built) and making back-in-stock alerts due
// when stock goes up from 0 (P9, CR-011).

export type ReceiveLineInput = { variantId: string; quantity: number };

export type ReceiveStockResult =
  { ok: true; receiptId: string; pieces: number } | { ok: false; error: string };

/**
 * Saves the delivery. Lines for the same variant are added together. Refused, with nothing written: no lines,
 * a quantity that is not a whole number of 1 or more, an unknown or switched-off variant.
 */
export async function receiveStock(
  actor: SessionStaff,
  input: ReceiveLineInput[],
): Promise<ReceiveStockResult> {
  await assertRole(actor, "stock.adjust");
  if (input.length === 0) return { ok: false, error: "Add at least one item to the delivery." };
  if (input.some((l) => !Number.isSafeInteger(l.quantity) || l.quantity < 1)) {
    return { ok: false, error: "Each quantity must be a whole number of 1 or more." };
  }

  const quantities = new Map<string, number>();
  for (const line of input) {
    quantities.set(line.variantId, (quantities.get(line.variantId) ?? 0) + line.quantity);
  }
  // Fixed order, like saveShopSale(), so a delivery and a sale lock the same variants in the same order.
  const variantIds = [...quantities.keys()].sort();

  const names = await variantNames(variantIds);
  if (names.size !== variantIds.length) {
    return { ok: false, error: "An item on the list was not found. Search for it again." };
  }
  const off = variantIds.find((id) => !names.get(id)!.enabled);
  if (off) return { ok: false, error: `${names.get(off)!.name} is switched off.` };

  return db.$transaction(async (tx) => {
    const receipt = await tx.stockReceipt.create({ data: { staffId: actor.staffId }, select: { id: true } });
    const moved = [];
    for (const variantId of variantIds) {
      const quantity = quantities.get(variantId)!;
      const m = await applyStockMovement(tx, {
        variantId,
        change: quantity,
        reason: "NEW_STOCK",
        staffId: actor.staffId,
        receiptId: receipt.id,
      });
      moved.push({ variantId, quantity, ...m });
    }
    await audit(tx, {
      staffId: actor.staffId,
      action: "stock.receive",
      entityType: "StockReceipt",
      entityId: receipt.id,
      after: { lines: moved },
    });
    return {
      ok: true,
      receiptId: receipt.id,
      pieces: moved.reduce((sum, m) => sum + m.quantity, 0),
    } as const;
  });
}
