"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ForbiddenError, requireRole } from "@/core/auth/require-role";
import type { SessionStaff } from "@/core/auth/session";
import { addFit, deleteFit, renameFit } from "@/core/catalog/fits";

// Fits (FR-CAT-010). Owner and Store Manager (01 §4): requireRole("fits.add") first.
// Thin: the rules live in src/core/catalog/fits.ts.

const PAGE = "/admin/fits";

/** The staff member of this request. No session: back to the login page. */
async function staffMember(): Promise<SessionStaff> {
  try {
    return await requireRole("fits.add");
  } catch (err) {
    if (err instanceof ForbiddenError) redirect("/admin/login");
    throw err;
  }
}

export type AddFitState = {
  error?: string;
  value?: string; // what was typed, kept when refused
  added?: { id: string; name: string };
};

export async function addFitAction(_prev: AddFitState, formData: FormData): Promise<AddFitState> {
  const actor = await staffMember();
  const value = String(formData.get("name") ?? "");
  const result = await addFit(actor, value);
  if (!result.ok) return { error: result.error, value };
  revalidatePath(PAGE);
  return { added: { id: result.id, name: value.trim() } };
}

export type RowState = { message?: string; error?: string };

export async function renameFitAction(_prev: RowState, formData: FormData): Promise<RowState> {
  const actor = await staffMember();
  const result = await renameFit(
    actor,
    String(formData.get("fitId") ?? ""),
    String(formData.get("name") ?? ""),
  );
  if (!result.ok) return { error: result.error };
  revalidatePath(PAGE);
  return { message: "Renamed." };
}

export async function deleteFitAction(_prev: RowState, formData: FormData): Promise<RowState> {
  const actor = await staffMember();
  const result = await deleteFit(actor, String(formData.get("fitId") ?? ""));
  if (!result.ok) return { error: result.error };
  revalidatePath(PAGE);
  return {};
}
