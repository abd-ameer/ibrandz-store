"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ForbiddenError, requireRole } from "@/core/auth/require-role";
import type { SessionStaff } from "@/core/auth/session";
import {
  createCategory,
  deleteCategory,
  renameCategory,
  type CategoryErrors,
} from "@/core/catalog/categories";

// Categories (FR-CAT-002). Owner and Store Manager (01 §4): requireRole("categories.manage") first.
// Thin: the rules live in src/core/catalog/categories.ts.

const PAGE = "/admin/categories";

/** The staff member of this request. No session: back to the login page. */
async function staffMember(): Promise<SessionStaff> {
  try {
    return await requireRole("categories.manage");
  } catch (err) {
    if (err instanceof ForbiddenError) redirect("/admin/login");
    throw err;
  }
}

export type AddCategoryState = {
  errors?: CategoryErrors;
  values?: { name: string; code: string; sizeList: string };
  added?: { id: string; name: string };
};

export async function addCategoryAction(
  _prev: AddCategoryState,
  formData: FormData,
): Promise<AddCategoryState> {
  const actor = await staffMember();
  const values = {
    name: String(formData.get("name") ?? ""),
    code: String(formData.get("code") ?? ""),
    sizeList: String(formData.get("sizeList") ?? ""),
  };
  const result = await createCategory(actor, values);
  if (!result.ok) return { errors: result.errors, values };
  revalidatePath(PAGE);
  return { added: { id: result.id, name: values.name.trim() } };
}

export type RowState = { message?: string; error?: string };

export async function renameCategoryAction(_prev: RowState, formData: FormData): Promise<RowState> {
  const actor = await staffMember();
  const result = await renameCategory(
    actor,
    String(formData.get("categoryId") ?? ""),
    String(formData.get("name") ?? ""),
  );
  if (!result.ok) return { error: result.error };
  revalidatePath(PAGE);
  return { message: "Renamed." };
}

export async function deleteCategoryAction(_prev: RowState, formData: FormData): Promise<RowState> {
  const actor = await staffMember();
  const result = await deleteCategory(actor, String(formData.get("categoryId") ?? ""));
  if (!result.ok) return { error: result.error };
  revalidatePath(PAGE);
  return {};
}
