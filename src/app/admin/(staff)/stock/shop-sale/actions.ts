"use server";

import { saveShopSale, type ShopSaleLineInput } from "@/core/stock/shop-sale";
import {
  getStockGrid,
  searchStockProducts,
  type StockGrid,
  type StockSearchResult,
} from "@/core/stock/stock-grid";
import type { GridSaveResult } from "@/core/stock/sale-lines";
import { saleStaff } from "./sale-staff";

// Thin: the rules live in src/core/stock/stock-grid.ts and shop-sale.ts (FR-INV-003).

export async function searchSaleProductsAction(q: string): Promise<StockSearchResult[]> {
  return searchStockProducts(await saleStaff(), String(q));
}

export async function saleGridAction(productId: string): Promise<StockGrid | null> {
  return getStockGrid(await saleStaff(), String(productId));
}

export async function saveShopSaleAction(lines: ShopSaleLineInput[]): Promise<GridSaveResult> {
  const actor = await saleStaff();
  if (!Array.isArray(lines)) return { ok: false, error: "Add at least one item to the sale." };
  const result = await saveShopSale(
    actor,
    lines.map((l) => ({ variantId: String(l?.variantId ?? ""), quantity: Number(l?.quantity) })),
  );
  if (!result.ok) return result;
  return { ok: true, message: `Sale saved: ${result.pieces} ${result.pieces === 1 ? "piece" : "pieces"}.` };
}
