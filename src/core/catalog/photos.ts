import "server-only";
import { roleAllows } from "../auth/permissions";
import { ForbiddenError } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { db } from "../db";
import type { Prisma } from "../generated/prisma/client";
import { storage, StorageError, type StoredPhoto } from "../storage";
import { COLOUR_TYPE } from "./option-types";

// Photos per colour (FR-CAT-008). 01 §4: Owner and Store Manager (key "products.manage"). The admin action
// calls requireRole() first; every helper here checks the role again.
// Files go through the storage adapter; the database keeps only key, width and height (DEC-162).

export const MAX_PHOTOS_PER_COLOUR = 6;

export type PhotoFile = { bytes: Uint8Array; contentType: string };

export type ProductPhotoItem = {
  id: string;
  colourId: string;
  url: string; // for <Image>: the storage loader adds the width (NFR-PERF-003)
  width: number;
  height: number;
};

export type AddPhotosResult = { ok: true; ids: string[] } | { ok: false; error: string };
export type ReorderPhotosResult = { ok: true } | { ok: false; error: string };
export type RemovePhotoResult = { ok: true; productId: string } | { ok: false; error: string };

const COLOUR_NOT_FOUND = "This colour was not found.";
const PHOTO_NOT_FOUND = "This photo was not found.";
const LIST_CHANGED = "The photos have changed. Reload the page and try again.";
const TOO_MANY = `A colour can have up to ${MAX_PHOTOS_PER_COLOUR} photos.`;

function assertProductManager(actor: SessionStaff): void {
  if (!roleAllows(actor.role, "products.manage")) throw new ForbiddenError("WRONG_ROLE", "products.manage");
}

/** The file of a form field, or null if none was chosen. Type and size are checked when it is stored. */
export async function readPhotoFile(value: FormDataEntryValue | null): Promise<PhotoFile | null> {
  if (value === null || typeof value === "string" || value.size === 0) return null;
  return { bytes: new Uint8Array(await value.arrayBuffer()), contentType: value.type };
}

/**
 * Removes a file whose row is already gone. A failure only leaves an unused file behind, so it is logged
 * and the change staff made still counts.
 */
export async function deleteStoredFile(key: string): Promise<void> {
  try {
    await storage().delete(key);
  } catch (err) {
    console.error(`Could not delete the stored file ${key}`, err);
  }
}

function findColour(productId: string, colourId: string) {
  return db.productOptionValue.findFirst({
    where: { id: colourId, productOption: { productId, optionType: { key: COLOUR_TYPE } } },
    select: { id: true },
  });
}

/** Makes other changes to this colour's photos wait, so the limit of 6 and the order hold. */
async function lockColour(tx: Prisma.TransactionClient, colourId: string): Promise<void> {
  await tx.$executeRaw`SELECT 1 FROM "ProductOptionValue" WHERE "id" = ${colourId} FOR UPDATE`;
}

/** The colours that have no photo (DEC-181), in the order given. */
export function coloursWithoutPhotos<C extends { id: string }>(
  colours: C[],
  photos: { colourId: string }[],
): C[] {
  const withPhoto = new Set(photos.map((p) => p.colourId));
  return colours.filter((c) => !withPhoto.has(c.id));
}

/**
 * The listing card's photo (FR-CAT-008): the first photo of the first colour that has one. `null`: show the
 * plain box (`NoPhotoBox`). `photos` in their order within each colour.
 */
export function listingPhotoFor<P extends { colourId: string }>(colourIds: string[], photos: P[]): P | null {
  for (const colourId of colourIds) {
    const photo = photos.find((p) => p.colourId === colourId);
    if (photo) return photo;
  }
  return null;
}

/** All photos of a product, in the order staff set within each colour. */
export async function listProductPhotos(actor: SessionStaff, productId: string): Promise<ProductPhotoItem[]> {
  assertProductManager(actor);
  const rows = await db.productPhoto.findMany({
    where: { productId },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((p) => ({
    id: p.id,
    colourId: p.optionValueId,
    url: storage().url(p.storageKey),
    width: p.width,
    height: p.height,
  }));
}

/** Adds photos after the colour's last one. All are added or none is. */
export async function addProductPhotos(
  actor: SessionStaff,
  productId: string,
  colourId: string,
  files: PhotoFile[],
): Promise<AddPhotosResult> {
  assertProductManager(actor);
  if (files.length === 0) return { ok: false, error: "Choose a photo." };
  if (!(await findColour(productId, colourId))) return { ok: false, error: COLOUR_NOT_FOUND };
  const where = { optionValueId: colourId };
  // Refuse before uploading anything; checked again under the lock below.
  if ((await db.productPhoto.count({ where })) + files.length > MAX_PHOTOS_PER_COLOUR)
    return { ok: false, error: TOO_MANY };

  const stored: StoredPhoto[] = [];
  let saved = false;
  try {
    for (const file of files)
      stored.push(await storage().put(`products/${productId}/photo`, file.bytes, file.contentType));
    const ids = await db.$transaction(async (tx) => {
      await lockColour(tx, colourId);
      const current = await tx.productPhoto.aggregate({ where, _count: true, _max: { position: true } });
      if (current._count + stored.length > MAX_PHOTOS_PER_COLOUR) return null;
      const first = (current._max.position ?? -1) + 1;
      const created: string[] = [];
      for (const [i, photo] of stored.entries()) {
        const row = await tx.productPhoto.create({
          data: {
            productId,
            optionValueId: colourId,
            storageKey: photo.key,
            sizes: {}, // Cloudinary makes the smaller copies when they are asked for
            width: photo.width,
            height: photo.height,
            position: first + i,
          },
        });
        created.push(row.id);
      }
      return created;
    });
    if (!ids) return { ok: false, error: TOO_MANY };
    saved = true;
    return { ok: true, ids };
  } catch (err) {
    if (err instanceof StorageError) return { ok: false, error: err.message };
    throw err;
  } finally {
    if (!saved) await Promise.all(stored.map((photo) => deleteStoredFile(photo.key)));
  }
}

/** Puts one colour's photos in this order. `photoIds` must be exactly that colour's photos. */
export async function reorderProductPhotos(
  actor: SessionStaff,
  productId: string,
  colourId: string,
  photoIds: string[],
): Promise<ReorderPhotosResult> {
  assertProductManager(actor);
  return db.$transaction(async (tx) => {
    await lockColour(tx, colourId);
    const rows = await tx.productPhoto.findMany({
      where: { productId, optionValueId: colourId },
      select: { id: true },
    });
    const given = new Set(photoIds);
    if (given.size !== photoIds.length || given.size !== rows.length || !rows.every((r) => given.has(r.id)))
      return { ok: false, error: LIST_CHANGED } as const;
    for (const [position, id] of photoIds.entries())
      await tx.productPhoto.update({ where: { id }, data: { position } });
    return { ok: true } as const;
  });
}

/** Removes a photo, then its stored file. */
export async function removeProductPhoto(actor: SessionStaff, photoId: string): Promise<RemovePhotoResult> {
  assertProductManager(actor);
  const photo = await db.productPhoto.findUnique({
    where: { id: photoId },
    select: { productId: true, storageKey: true },
  });
  if (!photo) return { ok: false, error: PHOTO_NOT_FOUND };
  const { count } = await db.productPhoto.deleteMany({ where: { id: photoId } });
  if (count === 0) return { ok: false, error: PHOTO_NOT_FOUND };
  await deleteStoredFile(photo.storageKey);
  return { ok: true, productId: photo.productId };
}
