import "server-only";
import { audit } from "../audit";
import { assertRole, ForbiddenError } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { db } from "../db";
import { applyStockMovement, InsufficientStockError } from "./apply-stock-movement";
import { labelVariants, OPTIONS_FOR_LABELS } from "./product-stock";

// Record shop sale (FR-INV-003): one Save writes the whole sale in one transaction: a ShopSale with its lines,
// one SHOP_SALE movement per line through applyStockMovement() (all linked to the sale), and one audit row.
// Both roles (01 §4 "stock.shopSale"): the action calls requireRole() first; this checks again.
// No price, payment or customer: this is not a till. The clash with an online order (FR-INV-004) is p3b-07:
// until then the screen caps a line at the box's stock, and a line that no longer fits refuses the sale.
// Undo (FR-INV-003, DEC-188): any sale inside its 10 minutes, by its saver or the Owner, once.

/** How long a saved shop sale can be undone (FR-INV-003). */
export const SHOP_SALE_UNDO_MINUTES = 10;
const UNDO_MS = SHOP_SALE_UNDO_MINUTES * 60_000;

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

export type UndoShopSaleResult = { ok: true; pieces: number } | { ok: false; error: string };

export const UNDO_MESSAGES = {
  notFound: "This sale was not found.",
  alreadyUndone: "This sale was already undone.",
  tooLate: `Undo is only possible for ${SHOP_SALE_UNDO_MINUTES} minutes after saving. Correct the stock with Adjust stock.`,
  clash: "This sale has a piece sold against an online order. It cannot be undone yet.",
} as const;

/**
 * Undoes a saved shop sale: one SHOP_SALE_UNDONE movement per line puts the stock back, linked to the sale.
 * Only within 10 minutes of saving, only by the person who saved it or the Owner (01 §4: a refused Store
 * Manager gets a DENIED audit row and a ForbiddenError), and only once: the sale is marked undone with a
 * conditional update (still not undone, still inside its 10 minutes), so two Undos at once put the stock back
 * once. A sale with a line that went through the clash choice (FR-INV-004) is refused until p3b-07.
 */
export async function undoShopSale(actor: SessionStaff, shopSaleId: string): Promise<UndoShopSaleResult> {
  await assertRole(actor, "stock.shopSale");
  const sale = await db.shopSale.findUnique({
    where: { id: shopSaleId },
    select: {
      id: true,
      staffId: true,
      createdAt: true,
      undoneAt: true,
      lines: { select: { variantId: true, quantity: true, clashChoice: true } },
    },
  });
  if (!sale) return { ok: false, error: UNDO_MESSAGES.notFound };
  if (sale.staffId !== actor.staffId && actor.role !== "OWNER") {
    await audit(db, {
      staffId: actor.staffId,
      action: "stock.shopSale.undo",
      entityType: "ShopSale",
      entityId: sale.id,
      outcome: "DENIED",
      after: { role: actor.role, savedBy: sale.staffId },
    });
    throw new ForbiddenError("WRONG_ROLE", "stock.shopSale");
  }
  if (sale.undoneAt) return { ok: false, error: UNDO_MESSAGES.alreadyUndone };
  const now = new Date();
  const since = new Date(now.getTime() - UNDO_MS);
  if (sale.createdAt <= since) return { ok: false, error: UNDO_MESSAGES.tooLate };
  if (sale.lines.some((l) => l.clashChoice)) return { ok: false, error: UNDO_MESSAGES.clash };

  // Fixed order, like saveShopSale(), so an Undo and a sale lock the same variants in the same order.
  const lines = [...sale.lines].sort((a, b) => (a.variantId < b.variantId ? -1 : 1));
  try {
    return await db.$transaction(async (tx) => {
      const marked = await tx.shopSale.updateMany({
        where: { id: sale.id, undoneAt: null, createdAt: { gt: since } },
        data: { undoneAt: now, undoneById: actor.staffId },
      });
      // Another Undo got there first (or the 10 minutes ran out just now).
      if (marked.count === 0) {
        const fresh = await tx.shopSale.findUniqueOrThrow({
          where: { id: sale.id },
          select: { undoneAt: true },
        });
        throw new Refused(fresh.undoneAt ? UNDO_MESSAGES.alreadyUndone : UNDO_MESSAGES.tooLate);
      }
      const moved = [];
      for (const line of lines) {
        const m = await applyStockMovement(tx, {
          variantId: line.variantId,
          change: line.quantity,
          reason: "SHOP_SALE_UNDONE",
          staffId: actor.staffId,
          shopSaleId: sale.id,
        });
        moved.push({ variantId: line.variantId, quantity: line.quantity, ...m });
      }
      await audit(tx, {
        staffId: actor.staffId,
        action: "stock.shopSale.undo",
        entityType: "ShopSale",
        entityId: sale.id,
        before: { savedBy: sale.staffId, savedAt: sale.createdAt.toISOString() },
        after: { lines: moved },
      });
      return { ok: true, pieces: moved.reduce((sum, m) => sum + m.quantity, 0) } as const;
    });
  } catch (err) {
    if (err instanceof Refused) return { ok: false, error: err.error };
    throw err;
  }
}

export type RecentShopSale = {
  id: string;
  createdAt: Date;
  undoUntil: Date;
  savedBy: string;
  pieces: number;
  lines: { name: string; quantity: number }[];
};

/**
 * The "Last 10 minutes" list (FR-INV-003, DEC-188): sales saved in the last 10 minutes and not undone, newest
 * first. A Store Manager sees only their own; the Owner sees everyone's, so they can undo any of them.
 */
export async function listRecentShopSales(actor: SessionStaff): Promise<RecentShopSale[]> {
  await assertRole(actor, "stock.shopSale");
  const sales = await db.shopSale.findMany({
    where: {
      undoneAt: null,
      createdAt: { gt: new Date(Date.now() - UNDO_MS) },
      ...(actor.role === "OWNER" ? {} : { staffId: actor.staffId }),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      staffId: true,
      createdAt: true,
      lines: { select: { variantId: true, quantity: true } },
    },
  });
  const staffNames = new Map(
    (
      await db.staff.findMany({
        where: { id: { in: [...new Set(sales.map((s) => s.staffId))] } },
        select: { id: true, name: true },
      })
    ).map((s) => [s.id, s.name]),
  );
  const names = await variantNames([...new Set(sales.flatMap((s) => s.lines.map((l) => l.variantId)))]);
  return sales.map((s) => {
    const lines = s.lines.map((l) => ({
      name: names.get(l.variantId)?.name ?? "Unknown item",
      quantity: l.quantity,
    }));
    return {
      id: s.id,
      createdAt: s.createdAt,
      undoUntil: new Date(s.createdAt.getTime() + UNDO_MS),
      savedBy: staffNames.get(s.staffId) ?? "Unknown",
      pieces: lines.reduce((sum, l) => sum + l.quantity, 0),
      lines,
    };
  });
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
