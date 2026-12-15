"use server";

import { revalidatePath } from "next/cache";
import { ForbiddenError } from "@/core/auth/require-role";
import {
  checkShopSaleClash,
  saveShopSale,
  undoShopSale,
  type ShopSaleLineInput,
} from "@/core/stock/shop-sale";
import {
  getStockGrid,
  searchStockProducts,
  type StockGrid,
  type StockSearchResult,
} from "@/core/stock/stock-grid";
import type { ClashCheck, GridSaveResult } from "@/core/stock/sale-lines";
import { saleStaff } from "./sale-staff";

// Thin: the rules live in src/core/stock/stock-grid.ts and shop-sale.ts (FR-INV-003, FR-INV-004).

const pieces = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;
// The "Last 10 minutes" list on this page shows the new state.
const refresh = () => revalidatePath("/admin/stock/shop-sale");

export async function searchSaleProductsAction(q: string): Promise<StockSearchResult[]> {
  return searchStockProducts(await saleStaff(), String(q));
}

export async function saleGridAction(productId: string): Promise<StockGrid | null> {
  return getStockGrid(await saleStaff(), String(productId));
}

/** A line over the stock (FR-INV-004): which Paid orders or live holds own the missing pieces. */
export async function checkShopSaleClashAction(variantId: string, quantity: number): Promise<ClashCheck> {
  return checkShopSaleClash(await saleStaff(), String(variantId), Number(quantity));
}

export async function saveShopSaleAction(lines: ShopSaleLineInput[]): Promise<GridSaveResult> {
  const actor = await saleStaff();
  if (!Array.isArray(lines)) return { ok: false, error: "Add at least one item to the sale." };
  const result = await saveShopSale(
    actor,
    lines.map((l) => ({
      variantId: String(l?.variantId ?? ""),
      quantity: Number(l?.quantity),
      alreadySoldInShop: l?.alreadySoldInShop === true,
    })),
  );
  if (!result.ok) return result;
  refresh();
  return { ok: true, message: `Sale saved: ${pieces(result.pieces)}.`, undoId: result.shopSaleId };
}

/** Undo (FR-INV-003): the saver or the Owner, within 10 minutes; undoShopSale() decides. */
export async function undoShopSaleAction(shopSaleId: string): Promise<GridSaveResult> {
  const actor = await saleStaff();
  try {
    const result = await undoShopSale(actor, String(shopSaleId));
    refresh(); // also after a refusal: the list on screen is out of date
    if (!result.ok) return result;
    const parts = [];
    if (result.pieces > 0 || result.returned === 0) parts.push(`${pieces(result.pieces)} back in stock`);
    if (result.returned > 0) parts.push(`${pieces(result.returned)} back with the online order`);
    return { ok: true, message: `Sale undone: ${parts.join(", ")}.` };
  } catch (err) {
    if (err instanceof ForbiddenError && err.reason === "WRONG_ROLE") {
      return { ok: false, error: "Only the person who saved this sale or the Owner can undo it." };
    }
    throw err;
  }
}
