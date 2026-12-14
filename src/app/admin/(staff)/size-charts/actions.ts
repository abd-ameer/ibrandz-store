"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ForbiddenError, requireRole } from "@/core/auth/require-role";
import type { SessionStaff } from "@/core/auth/session";
import { readPhotoFile } from "@/core/catalog/photos";
import { removeSizeChart, setCategorySizeChart } from "@/core/catalog/size-charts";

// Category size charts (FR-CAT-009). Owner and Store Manager (01 §4): requireRole("categories.manage") first.
// Thin: the rules live in src/core/catalog/size-charts.ts.

export type ChartState = { error?: string };

async function staffMember(): Promise<SessionStaff> {
  try {
    return await requireRole("categories.manage");
  } catch (err) {
    if (err instanceof ForbiddenError) redirect("/admin/login");
    throw err;
  }
}

// A category chart also shows on the product pages that have no chart of their own.
function refresh() {
  revalidatePath("/admin/size-charts");
  revalidatePath("/admin/products", "layout");
}

export async function setCategorySizeChartAction(_prev: ChartState, formData: FormData): Promise<ChartState> {
  const actor = await staffMember();
  const file = await readPhotoFile(formData.get("photo"));
  if (!file) return { error: "Choose a photo." };
  const result = await setCategorySizeChart(actor, String(formData.get("categoryId") ?? ""), file);
  if (!result.ok) return { error: result.error };
  refresh();
  return {};
}

export async function removeCategorySizeChartAction(
  _prev: ChartState,
  formData: FormData,
): Promise<ChartState> {
  const actor = await staffMember();
  const result = await removeSizeChart(actor, { categoryId: String(formData.get("categoryId") ?? "") });
  if (!result.ok) return { error: result.error };
  refresh();
  return {};
}
