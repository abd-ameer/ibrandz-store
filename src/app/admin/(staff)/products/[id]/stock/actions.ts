"use server";

import { revalidatePath } from "next/cache";
import { adjustStock, type AdjustStockErrors } from "@/core/stock/adjust-stock";
import { stockStaff } from "./stock-staff";

// Thin: the rules live in src/core/stock/adjust-stock.ts (FR-INV-006).

export type AdjustState = {
  errors?: AdjustStockErrors;
  error?: string;
  /** "5 → 3" after a save. */
  saved?: { before: number; after: number };
};

/** Saves the typed or -/+ number as the variant's new stock, measured against the stock the page showed. */
export async function adjustStockAction(_prev: AdjustState, formData: FormData): Promise<AdjustState> {
  const actor = await stockStaff();
  const typed = String(formData.get("newStock") ?? "").trim();
  if (!/^-?\d+$/.test(typed)) return { errors: { stock: "Enter a whole number." } };
  const result = await adjustStock(actor, {
    variantId: String(formData.get("variantId") ?? ""),
    newStock: Number(typed),
    expectedStock: Number(formData.get("expectedStock")),
    reason: String(formData.get("reason") ?? ""),
    note: String(formData.get("note") ?? ""),
  });
  if (!result.ok) return "errors" in result ? { errors: result.errors } : { error: result.error };
  revalidatePath(`/admin/products/${result.productId}/stock`);
  return { saved: { before: result.stockBefore, after: result.stockAfter } };
}
