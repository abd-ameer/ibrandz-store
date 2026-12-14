"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createProduct,
  setVariantEnabled,
  updateProduct,
  type ProductErrors,
  type ProductInput,
} from "@/core/catalog/products";
import { publishProduct, unpublishProduct } from "@/core/catalog/publish";
import { staffMember } from "./_components/staff-member";

// Thin: the rules live in src/core/catalog/products.ts, which also checks the input.

const PAGE = "/admin/products";

export type SaveState = { errors?: ProductErrors; error?: string; saved?: boolean };

/** Creates the product (`productId` null) and opens it, or saves the existing one. */
export async function saveProductAction(productId: string | null, input: ProductInput): Promise<SaveState> {
  const actor = await staffMember();
  if (productId === null) {
    const result = await createProduct(actor, input);
    if (!result.ok) return { errors: result.errors };
    revalidatePath(PAGE);
    redirect(`${PAGE}/${result.id}`);
  }
  const result = await updateProduct(actor, String(productId), input);
  if (!result.ok) return { errors: result.errors, error: result.error };
  revalidatePath(PAGE, "layout");
  return { saved: true };
}

export type VariantState = { error?: string };

export async function setVariantEnabledAction(
  _prev: VariantState,
  formData: FormData,
): Promise<VariantState> {
  const actor = await staffMember();
  const result = await setVariantEnabled(
    actor,
    String(formData.get("variantId") ?? ""),
    formData.get("enabled") === "true",
  );
  if (!result.ok) return { error: result.error };
  revalidatePath(`${PAGE}/${result.productId}`);
  return {};
}

export type PublishState = { error?: string };

/** Publish (no confirm) or Hide (after the confirm step, DEC-179): `publish` is "true" or "false". */
export async function setPublishedAction(_prev: PublishState, formData: FormData): Promise<PublishState> {
  const actor = await staffMember();
  const productId = String(formData.get("productId") ?? "");
  const result =
    formData.get("publish") === "true"
      ? await publishProduct(actor, productId)
      : await unpublishProduct(actor, productId);
  if (!result.ok) return { error: result.error };
  revalidatePath(PAGE, "layout");
  return {};
}
