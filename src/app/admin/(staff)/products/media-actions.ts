"use server";

import { revalidatePath } from "next/cache";
import {
  addProductPhotos,
  readPhotoFile,
  removeProductPhoto,
  reorderProductPhotos,
} from "@/core/catalog/photos";
import { removeSizeChart, setProductSizeChart } from "@/core/catalog/size-charts";
import { staffMember } from "./_components/staff-member";

// Photos and the product's own size chart (FR-CAT-008, FR-CAT-009). Thin: the rules live in
// src/core/catalog/photos.ts and size-charts.ts.

export type MediaState = { error?: string };

const field = (formData: FormData, name: string) => String(formData.get(name) ?? "");
const refresh = (productId: string) => revalidatePath(`/admin/products/${productId}`);

export async function addPhotoAction(_prev: MediaState, formData: FormData): Promise<MediaState> {
  const actor = await staffMember();
  const productId = field(formData, "productId");
  const file = await readPhotoFile(formData.get("photo"));
  const result = await addProductPhotos(actor, productId, field(formData, "colourId"), file ? [file] : []);
  if (!result.ok) return { error: result.error };
  refresh(productId);
  return {};
}

export async function reorderPhotosAction(_prev: MediaState, formData: FormData): Promise<MediaState> {
  const actor = await staffMember();
  const productId = field(formData, "productId");
  const result = await reorderProductPhotos(
    actor,
    productId,
    field(formData, "colourId"),
    field(formData, "order").split(","),
  );
  refresh(productId); // also after a refusal: the list on screen is out of date
  return result.ok ? {} : { error: result.error };
}

export async function removePhotoAction(_prev: MediaState, formData: FormData): Promise<MediaState> {
  const actor = await staffMember();
  const result = await removeProductPhoto(actor, field(formData, "photoId"));
  if (!result.ok) return { error: result.error };
  refresh(result.productId);
  return {};
}

export async function setProductSizeChartAction(_prev: MediaState, formData: FormData): Promise<MediaState> {
  const actor = await staffMember();
  const productId = field(formData, "productId");
  const file = await readPhotoFile(formData.get("photo"));
  if (!file) return { error: "Choose a photo." };
  const result = await setProductSizeChart(actor, productId, file);
  if (!result.ok) return { error: result.error };
  refresh(productId);
  return {};
}

export async function removeProductSizeChartAction(
  _prev: MediaState,
  formData: FormData,
): Promise<MediaState> {
  const actor = await staffMember();
  const productId = field(formData, "productId");
  const result = await removeSizeChart(actor, { productId });
  if (!result.ok) return { error: result.error };
  refresh(productId);
  return {};
}
