import "server-only";
import { audit } from "../audit";
import { assertRole, ForbiddenError } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { db } from "../db";
import type { Prisma } from "../generated/prisma/client";
import { applyStockMovement, InsufficientStockError } from "./apply-stock-movement";
import type { ClashCheck, ClashOwner } from "./sale-lines";
import { variantNames } from "./stock-grid";

// Record shop sale (FR-INV-003): one Save writes the whole sale in one transaction: a ShopSale with its lines,
// one SHOP_SALE movement per line through applyStockMovement() (all linked to the sale), and one audit row.
// Both roles (01 §4 "stock.shopSale"): the action calls requireRole() first; this checks again.
// No price, payment or customer: this is not a till.
// Clash (FR-INV-004, DEC-187): a line over the stock may be saved as "Already sold in shop" when Paid (not Packed)
// orders or live holds own the missing pieces. It takes only the stock that exists (stock never goes below 0) and
// each owner, newest first (holds, then Paid orders), gets its own line: an order line gets an "Item missing"
// MissingItemFlag whose id is that line's id (so Undo finds it), a hold line marks Hold.soldInShopAt.
// Undo (FR-INV-003, DEC-188): any sale inside its 10 minutes, by its saver or the Owner, once.
//
// Lock order, the same as releaseHolds() (holds, then variants sorted), so a sale and a hold release cannot
// deadlock: live holds of the clash variants first, then each variant in id order.

/** How long a saved shop sale can be undone (FR-INV-003). */
export const SHOP_SALE_UNDO_MINUTES = 10;
const UNDO_MS = SHOP_SALE_UNDO_MINUTES * 60_000;

/** `alreadySoldInShop`: staff chose "Already sold in shop" for this line (FR-INV-004). */
export type ShopSaleLineInput = { variantId: string; quantity: number; alreadySoldInShop?: boolean };

export type SaveShopSaleResult =
  { ok: true; shopSaleId: string; pieces: number } | { ok: false; error: string };

/** A refusal found inside the transaction: it rolls back and the message goes to the screen. */
class Refused extends Error {
  constructor(readonly error: string) {
    super(error);
  }
}

type Owner =
  | { kind: "hold"; holdId: string; quantity: number }
  | { kind: "order"; orderId: string; number: number; quantity: number };

/**
 * Who owns `need` pieces of the variant that the stock does not show (FR-INV-004, DEC-187, CR-019): live holds
 * (HELD, not expired) newest first, then Paid orders (not Packed) newest first. A hold's pieces already marked by
 * a shop sale that is not undone, and an order's pieces under an open "Item missing" flag, are lost already and
 * are not counted again. Returns as many owners as it takes to cover `need` (fewer if there are not enough).
 */
async function findClashOwners(
  tx: Prisma.TransactionClient,
  variantId: string,
  need: number,
  now: Date,
): Promise<Owner[]> {
  if (need <= 0) return [];
  const owners: Owner[] = [];
  let left = need;

  const holds = await tx.hold.findMany({
    where: { variantId, status: "HELD", expiresAt: { gt: now } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true, quantity: true },
  });
  const marked = await tx.shopSaleLine.findMany({
    where: { clashHoldId: { in: holds.map((h) => h.id) }, shopSale: { undoneAt: null } },
    select: { clashHoldId: true, quantity: true },
  });
  for (const hold of holds) {
    if (left === 0) break;
    const lost = marked.filter((m) => m.clashHoldId === hold.id).reduce((sum, m) => sum + m.quantity, 0);
    const take = Math.min(left, hold.quantity - lost);
    if (take <= 0) continue;
    owners.push({ kind: "hold", holdId: hold.id, quantity: take });
    left -= take;
  }
  if (left === 0) return owners;

  const lines = await tx.orderLine.findMany({
    where: { variantId, order: { status: "PAID" } },
    select: {
      quantity: true,
      removedQuantity: true,
      order: { select: { id: true, number: true, createdAt: true } },
    },
  });
  const orders = new Map<string, { id: string; number: number; createdAt: Date; pieces: number }>();
  for (const line of lines) {
    const o = orders.get(line.order.id) ?? { ...line.order, pieces: 0 };
    o.pieces += line.quantity - line.removedQuantity;
    orders.set(o.id, o);
  }
  const flags = await tx.missingItemFlag.findMany({
    where: { variantId, orderId: { in: [...orders.keys()] }, resolvedAt: null },
    select: { orderId: true, quantity: true },
  });
  const newestFirst = [...orders.values()].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.number - a.number,
  );
  for (const order of newestFirst) {
    if (left === 0) break;
    const lost = flags.filter((f) => f.orderId === order.id).reduce((sum, f) => sum + f.quantity, 0);
    const take = Math.min(left, order.pieces - lost);
    if (take <= 0) continue;
    owners.push({ kind: "order", orderId: order.id, number: order.number, quantity: take });
    left -= take;
  }
  return owners;
}

function ownerView(o: Owner): ClashOwner {
  return o.kind === "hold"
    ? { kind: "hold", quantity: o.quantity }
    : { kind: "order", number: o.number, quantity: o.quantity };
}

/**
 * The clash check of the Record shop sale screen (FR-INV-004), for a line of `quantity` pieces that is over the
 * stock: who owns the missing pieces. No owners: the screen caps the line at `stock` ("Only 2 in stock").
 * Reads only; saveShopSale() finds the owners again inside its transaction.
 */
export async function checkShopSaleClash(
  actor: SessionStaff,
  variantId: string,
  quantity: number,
): Promise<ClashCheck> {
  await assertRole(actor, "stock.shopSale");
  const variant = await db.variant.findUnique({
    where: { id: variantId },
    select: { stock: true, enabled: true },
  });
  if (!variant || !variant.enabled || !Number.isSafeInteger(quantity) || quantity < 1) {
    return { stock: variant?.stock ?? 0, max: variant?.stock ?? 0, owners: [] };
  }
  const owners = await db.$transaction((tx) =>
    findClashOwners(tx, variantId, quantity - variant.stock, new Date()),
  );
  return {
    stock: variant.stock,
    max: variant.stock + owners.reduce((sum, o) => sum + o.quantity, 0),
    owners: owners.map(ownerView),
  };
}

/**
 * Saves the sale. Lines for the same variant are added together. Refused, with nothing written: no lines,
 * a quantity that is not a whole number of 1 or more, an unknown or switched-off variant, and a line over the
 * variant's stock now (the stock changed since the grid was read, or another sale got the piece first), unless
 * the line is "Already sold in shop" and Paid orders or live holds own every missing piece (FR-INV-004).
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
  const soldInShop = new Set<string>();
  for (const line of input) {
    quantities.set(line.variantId, (quantities.get(line.variantId) ?? 0) + line.quantity);
    if (line.alreadySoldInShop === true) soldInShop.add(line.variantId);
  }
  // Fixed order, so two sales with the same variants lock them in the same order.
  const variantIds = [...quantities.keys()].sort();

  const names = await variantNames(variantIds);
  if (names.size !== variantIds.length) {
    return { ok: false, error: "An item on the list was not found. Search for it again." };
  }
  const off = variantIds.find((id) => !names.get(id)!.enabled);
  if (off) return { ok: false, error: `${names.get(off)!.name} is switched off.` };

  const notEnough = (variantId: string, available: number) =>
    new Refused(
      `${names.get(variantId)!.name} has only ${available} in stock now. ` +
        "The sale was not saved: check the list and save again.",
    );

  try {
    return await db.$transaction(async (tx) => {
      const now = new Date();
      const clashIds = variantIds.filter((id) => soldInShop.has(id));
      // Holds before variants, like releaseHolds(): their live holds stay HELD until this sale is saved.
      if (clashIds.length > 0) {
        await tx.$queryRaw`
          SELECT "id" FROM "Hold"
          WHERE "variantId" = ANY(${clashIds}) AND "status" = 'HELD'
          ORDER BY "id" FOR UPDATE`;
      }
      const sale = await tx.shopSale.create({
        data: { staffId: actor.staffId, createdAt: now },
        select: { id: true },
      });
      const moved = [];
      const clashes = [];
      for (const variantId of variantIds) {
        const quantity = quantities.get(variantId)!;
        let take = quantity;
        let owners: Owner[] = [];
        if (soldInShop.has(variantId)) {
          // Locks the variant, so two sales cannot both hand the same order's piece to the shop.
          const [row] = await tx.$queryRaw<{ stock: number }[]>`
            SELECT "stock" FROM "Variant" WHERE "id" = ${variantId} FOR UPDATE`;
          const stock = Number(row.stock);
          take = Math.min(quantity, stock);
          owners = await findClashOwners(tx, variantId, quantity - take, now);
          const covered = owners.reduce((sum, o) => sum + o.quantity, 0);
          if (take + covered < quantity) throw notEnough(variantId, stock);
        }
        if (take > 0) {
          await tx.shopSaleLine.create({ data: { shopSaleId: sale.id, variantId, quantity: take } });
          try {
            const m = await applyStockMovement(tx, {
              variantId,
              change: -take,
              reason: "SHOP_SALE",
              staffId: actor.staffId,
              shopSaleId: sale.id,
            });
            moved.push({ variantId, quantity: take, ...m });
          } catch (err) {
            if (!(err instanceof InsufficientStockError)) throw err;
            throw notEnough(variantId, err.available);
          }
        }
        for (const owner of owners) {
          const line = await tx.shopSaleLine.create({
            data: {
              shopSaleId: sale.id,
              variantId,
              quantity: owner.quantity,
              clashChoice: "ALREADY_SOLD_IN_SHOP",
              ...(owner.kind === "order" ? { clashOrderId: owner.orderId } : { clashHoldId: owner.holdId }),
            },
            select: { id: true },
          });
          if (owner.kind === "order") {
            // "Item missing: Black / M x1" on the order (FR-INV-004). Same id as the line, for Undo (DEC-188).
            await tx.missingItemFlag.create({
              data: {
                id: line.id,
                orderId: owner.orderId,
                variantId,
                quantity: owner.quantity,
                source: "SHOP_SALE_CLASH",
                staffId: actor.staffId,
                createdAt: now,
              },
            });
            await audit(tx, {
              staffId: actor.staffId,
              action: "order.missingItem.add",
              entityType: "Order",
              entityId: owner.orderId,
              after: {
                flagId: line.id,
                variantId,
                quantity: owner.quantity,
                source: "SHOP_SALE_CLASH",
                shopSaleId: sale.id,
              },
            });
          } else {
            // If this payment succeeds, the new Paid order gets "Item missing" straight away (P5).
            await tx.hold.update({ where: { id: owner.holdId }, data: { soldInShopAt: now } });
            await audit(tx, {
              staffId: actor.staffId,
              action: "hold.soldInShop",
              entityType: "Hold",
              entityId: owner.holdId,
              after: { variantId, quantity: owner.quantity, shopSaleId: sale.id },
            });
          }
          clashes.push({ lineId: line.id, variantId, ...ownerAudit(owner) });
        }
      }
      await audit(tx, {
        staffId: actor.staffId,
        action: "stock.shopSale",
        entityType: "ShopSale",
        entityId: sale.id,
        after: clashes.length > 0 ? { lines: moved, clashes } : { lines: moved },
      });
      return {
        ok: true,
        shopSaleId: sale.id,
        pieces: [...quantities.values()].reduce((a, b) => a + b, 0),
      } as const;
    });
  } catch (err) {
    if (err instanceof Refused) return { ok: false, error: err.error };
    throw err;
  }
}

function ownerAudit(o: Owner) {
  return o.kind === "hold"
    ? { holdId: o.holdId, quantity: o.quantity }
    : { orderId: o.orderId, quantity: o.quantity };
}

/** `pieces`: back in stock. `returned`: clash pieces that went back to their online order or hold (DEC-188). */
export type UndoShopSaleResult =
  { ok: true; pieces: number; returned: number } | { ok: false; error: string };

export const UNDO_MESSAGES = {
  notFound: "This sale was not found.",
  alreadyUndone: "This sale was already undone.",
  tooLate: `Undo is only possible for ${SHOP_SALE_UNDO_MINUTES} minutes after saving. Correct the stock with Adjust stock.`,
} as const;

type UndoLine = {
  id: string;
  variantId: string;
  quantity: number;
  clashOrderId: string | null;
  clashHoldId: string | null;
};

/**
 * DEC-188: a line saved as "Already sold in shop". The piece is back, so it belongs to its online order again.
 * Order: the line's "Item missing" flag (same id as the line) still open is cleared and no stock changes; already
 * handled (resolved by a removal or a cancellation) the pieces go back to stock. Hold: the mark is cleared (unless
 * another sale still marks it) and no stock changes: while HELD the hold keeps its pieces, and a release already
 * gave every held piece back. A hold that became a Paid order is treated like that order's "Item missing"
 * (HELD_PIECE_SOLD) flag, set by P5. Returns the pieces that go back to stock.
 */
async function undoClashLine(
  tx: Prisma.TransactionClient,
  actor: SessionStaff,
  shopSaleId: string,
  line: UndoLine,
  now: Date,
): Promise<number> {
  if (line.clashOrderId) {
    const cleared = await tx.missingItemFlag.updateMany({
      where: { id: line.id, resolvedAt: null },
      data: { resolvedAt: now },
    });
    await audit(tx, {
      staffId: actor.staffId,
      action: cleared.count === 1 ? "order.missingItem.clear" : "order.missingItem.undoAfterHandled",
      entityType: "Order",
      entityId: line.clashOrderId,
      after: { flagId: line.id, variantId: line.variantId, quantity: line.quantity, shopSaleId },
    });
    return cleared.count === 1 ? 0 : line.quantity;
  }
  const hold = await tx.hold.findUniqueOrThrow({
    where: { id: line.clashHoldId! },
    select: { id: true, orderId: true, status: true },
  });
  // This sale is already marked undone, so only other sales' lines are counted.
  const stillMarked = await tx.shopSaleLine.count({
    where: { clashHoldId: hold.id, shopSale: { undoneAt: null } },
  });
  if (stillMarked === 0) {
    await tx.hold.update({ where: { id: hold.id }, data: { soldInShopAt: null } });
  }
  let back = 0;
  if (hold.status === "CONVERTED") {
    const flag = await tx.missingItemFlag.findFirst({
      where: {
        orderId: hold.orderId,
        variantId: line.variantId,
        source: "HELD_PIECE_SOLD",
        resolvedAt: null,
      },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    const cleared = flag
      ? await tx.missingItemFlag.updateMany({
          where: { id: flag.id, resolvedAt: null },
          data: { resolvedAt: now },
        })
      : { count: 0 };
    back = cleared.count === 1 ? 0 : line.quantity;
  }
  await audit(tx, {
    staffId: actor.staffId,
    action: "hold.soldInShop.clear",
    entityType: "Hold",
    entityId: hold.id,
    after: {
      variantId: line.variantId,
      quantity: line.quantity,
      shopSaleId,
      markCleared: stillMarked === 0,
      back,
    },
  });
  return back;
}

/**
 * Undoes a saved shop sale: one SHOP_SALE_UNDONE movement per variant puts the stock back, linked to the sale.
 * Only within 10 minutes of saving, only by the person who saved it or the Owner (01 §4: a refused Store
 * Manager gets a DENIED audit row and a ForbiddenError), and only once: the sale is marked undone with a
 * conditional update (still not undone, still inside its 10 minutes), so two Undos at once put the stock back
 * once. "Already sold in shop" lines follow DEC-188 (undoClashLine()).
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
      lines: {
        select: { id: true, variantId: true, quantity: true, clashOrderId: true, clashHoldId: true },
      },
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

  const byLine = (a: UndoLine, b: UndoLine) =>
    a.variantId < b.variantId ? -1 : a.variantId > b.variantId ? 1 : a.id < b.id ? -1 : 1;
  const clashLines = sale.lines.filter((l) => l.clashOrderId || l.clashHoldId).sort(byLine);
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
      // Flags and hold marks first, then the variants in a fixed order (the same lock order as saveShopSale()).
      const back = new Map<string, number>();
      for (const line of sale.lines) {
        if (line.clashOrderId || line.clashHoldId) continue;
        back.set(line.variantId, (back.get(line.variantId) ?? 0) + line.quantity);
      }
      let returned = 0;
      for (const line of clashLines) {
        const pieces = await undoClashLine(tx, actor, sale.id, line, now);
        returned += line.quantity - pieces;
        if (pieces > 0) back.set(line.variantId, (back.get(line.variantId) ?? 0) + pieces);
      }
      const moved = [];
      for (const variantId of [...back.keys()].sort()) {
        const quantity = back.get(variantId)!;
        const m = await applyStockMovement(tx, {
          variantId,
          change: quantity,
          reason: "SHOP_SALE_UNDONE",
          staffId: actor.staffId,
          shopSaleId: sale.id,
        });
        moved.push({ variantId, quantity, ...m });
      }
      await audit(tx, {
        staffId: actor.staffId,
        action: "stock.shopSale.undo",
        entityType: "ShopSale",
        entityId: sale.id,
        before: { savedBy: sale.staffId, savedAt: sale.createdAt.toISOString() },
        after: { lines: moved, ...(clashLines.length > 0 ? { returned } : {}) },
      });
      return { ok: true, pieces: moved.reduce((sum, m) => sum + m.quantity, 0), returned } as const;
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
    // An "Already sold in shop" line is saved as one row per owner (FR-INV-004): shown as one line per variant.
    const byVariant = new Map<string, number>();
    for (const l of s.lines) byVariant.set(l.variantId, (byVariant.get(l.variantId) ?? 0) + l.quantity);
    const lines = [...byVariant].map(([variantId, quantity]) => ({
      name: names.get(variantId)?.name ?? "Unknown item",
      quantity,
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
