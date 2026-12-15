import "server-only";
import { audit } from "../audit";
import { assertRole } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { db } from "../db";
import { applyStockMovement, InsufficientStockError } from "./apply-stock-movement";
import { labelVariants, OPTIONS_FOR_LABELS } from "./product-stock";

// Record shop sale (FR-INV-003): one Save writes the whole sale in one transaction: a ShopSale with its lines,
// one SHOP_SALE movement per line through applyStockMovement() (all linked to the sale), and one audit row.
// Both roles (01 §4 "stock.shopSale"): the action calls requireRole() first; this checks again.
// No price, payment or customer: this is not a till. The clash with an online order (FR-INV-004) is p3b-07:
// until then the screen caps a line at the box's stock, and a line that no longer fits refuses the sale.

export type ShopSaleLineInput = { variantId: string; quantity: number };

export type SaveShopSaleResult =
  { ok: true; shopSaleId: string; pieces: number } | { ok: false; error: string };

/** A refusal found inside the transaction: it rolls back and the message goes to the screen. */
class Refused extends Error {
  constructor(readonly error: string) {
    super(error);
  }
}

/**
 * Saves the sale. Lines for the same variant are added together. Refused, with nothing written: no lines,
 * a quantity that is not a whole number of 1 or more, an unknown or switched-off variant, and a line over the
 * variant's stock now (the stock changed since the grid was read, or another sale got the piece first).
 */
export async function saveShopSale(
  actor: SessionStaff,
  input: ShopSaleLineInput[],
): Promise<SaveShopSaleResult> {
  await assertRole(actor, "stock.shopSale");
  if (input.length === 0) return { ok: false, error: "Add at least one item to the sale." };
  if (input.some((l) => !Number.isSafeInteger(l.quantity) || l.quantity < 1)) {
    return { ok: false, error: "Each quantity must be a whole number of 1 or more." };
  }

  const quantities = new Map<string, number>();
  for (const line of input) {
    quantities.set(line.variantId, (quantities.get(line.variantId) ?? 0) + line.quantity);
  }
  // Fixed order, so two sales with the same variants lock them in the same order.
  const variantIds = [...quantities.keys()].sort();

  const names = await variantNames(variantIds);
  if (names.size !== variantIds.length) {
    return { ok: false, error: "An item on the list was not found. Search for it again." };
  }
  const off = variantIds.find((id) => !names.get(id)!.enabled);
  if (off) return { ok: false, error: `${names.get(off)!.name} is switched off.` };

  try {
    return await db.$transaction(async (tx) => {
      const sale = await tx.shopSale.create({
        data: {
          staffId: actor.staffId,
          lines: {
            create: variantIds.map((variantId) => ({ variantId, quantity: quantities.get(variantId)! })),
          },
        },
        select: { id: true },
      });
      const moved = [];
      for (const variantId of variantIds) {
        try {
          const m = await applyStockMovement(tx, {
            variantId,
            change: -quantities.get(variantId)!,
            reason: "SHOP_SALE",
            staffId: actor.staffId,
            shopSaleId: sale.id,
          });
          moved.push({ variantId, quantity: quantities.get(variantId)!, ...m });
        } catch (err) {
          if (!(err instanceof InsufficientStockError)) throw err;
          throw new Refused(
            `${names.get(variantId)!.name} has only ${err.available} in stock now. ` +
              "The sale was not saved: check the list and save again.",
          );
        }
      }
      await audit(tx, {
        staffId: actor.staffId,
        action: "stock.shopSale",
        entityType: "ShopSale",
        entityId: sale.id,
        after: { lines: moved },
      });
      return {
        ok: true,
        shopSaleId: sale.id,
        pieces: moved.reduce((sum, m) => sum + m.quantity, 0),
      } as const;
    });
  } catch (err) {
    if (err instanceof Refused) return { ok: false, error: err.error };
    throw err;
  }
}

/** "Slim Chino Navy / 32" and whether the box is switched on, per variant. */
async function variantNames(variantIds: string[]): Promise<Map<string, { name: string; enabled: boolean }>> {
  const variants = await db.variant.findMany({
    where: { id: { in: variantIds } },
    select: {
      id: true,
      sku: true,
      enabled: true,
      optionValues: { select: { optionValueId: true } },
      product: { select: { name: true, options: OPTIONS_FOR_LABELS } },
    },
  });
  return new Map(
    variants.map((v) => {
      const [labelled] = labelVariants(v.product.options, [v]);
      return [v.id, { name: `${v.product.name} ${labelled.label}`, enabled: v.enabled }];
    }),
  );
}
