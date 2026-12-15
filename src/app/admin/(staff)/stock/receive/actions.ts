"use server";

import { receiveStock, type ReceiveLineInput } from "@/core/stock/receive";
import type { GridSaveResult } from "@/core/stock/sale-lines";
import {
  getStockGrid,
  searchStockProducts,
  type StockGrid,
  type StockSearchResult,
} from "@/core/stock/stock-grid";
import { receiveStaff } from "./receive-staff";

// Thin: the rules live in src/core/stock/stock-grid.ts and receive.ts (FR-INV-007).

const pieces = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;

export async function searchReceiveProductsAction(q: string): Promise<StockSearchResult[]> {
  return searchStockProducts(await receiveStaff(), String(q));
}

export async function receiveGridAction(productId: string): Promise<StockGrid | null> {
  return getStockGrid(await receiveStaff(), String(productId));
}

export async function receiveStockAction(lines: ReceiveLineInput[]): Promise<GridSaveResult> {
  const actor = await receiveStaff();
  if (!Array.isArray(lines)) return { ok: false, error: "Add at least one item to the delivery." };
  const result = await receiveStock(
    actor,
    lines.map((l) => ({ variantId: String(l?.variantId ?? ""), quantity: Number(l?.quantity) })),
  );
  if (!result.ok) return result;
  return { ok: true, message: `Delivery saved: ${pieces(result.pieces)} added. Receipt ${result.receiptId}.` };
}
