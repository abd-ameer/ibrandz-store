"use server";

import { revalidatePath } from "next/cache";
import { setLowStockThreshold } from "@/core/stock/low-stock";
import { thresholdStaff } from "./threshold-staff";

// Thin: the rule lives in src/core/stock/low-stock.ts (FR-ADM-007).

export type ThresholdState = { error?: string; saved?: number; value?: string };

export async function setThresholdAction(_prev: ThresholdState, formData: FormData): Promise<ThresholdState> {
  const actor = await thresholdStaff();
  const typed = String(formData.get("threshold") ?? "").trim();
  if (!/^\d+$/.test(typed)) return { error: "Enter a whole number, 0 or more.", value: typed };
  const result = await setLowStockThreshold(actor, Number(typed));
  if (!result.ok) return { error: result.error, value: typed };
  revalidatePath("/admin", "layout");
  return { saved: result.after };
}
