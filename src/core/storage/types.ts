// The storage contract and the checks every implementation runs (NFR-STOR-001, FR-CAT-008).
// The database keeps only key, width and height; URLs are built when a page is shown.
import { randomUUID } from "node:crypto";
import { imageSize } from "image-size";

export interface StoredPhoto {
  key: string;
  /** Pixel size as shown on screen (EXIF rotation applied), so pages can reserve the space. */
  width: number;
  height: number;
}

export interface Storage {
  /**
   * Saves a new photo. `key` is a path such as `products/<id>/front`: the adapter puts its folder in front and
   * a random part at the end, so nothing is ever overwritten. Keep the returned key, not the one passed in.
   */
  put(key: string, bytes: Uint8Array, contentType: string): Promise<StoredPhoto>;
  url(key: string, opts?: { width?: number }): string;
  /** Removes the photo. Deleting a photo that is already gone is not an error. */
  delete(key: string): Promise<void>;
}

export class StorageError extends Error {
  override name = "StorageError";
}

/** FR-CAT-008: max 5 MB each. */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** FR-CAT-008: JPG, PNG or WEBP. Content type to file extension. */
export const PHOTO_TYPES: Record<string, "jpg" | "png" | "webp"> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** The stored key for an upload: under the folder, never the same twice, no extension. */
export function newKey(folder: string, key: string): string {
  return `${folder}/${key.replace(/\.[^./]*$/, "")}-${randomUUID()}`;
}

/** Keys are relative paths of plain names: no `..`, no leading slash, no hidden files. */
export function assertSafeKey(key: string): void {
  const safe =
    !key.includes("..") && key.split("/").every((part) => /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(part));
  if (!safe) throw new StorageError(`Unsafe storage key: ${JSON.stringify(key)}`);
}

/** Run before any upload. Refuses a bad key, a file over 5 MB and anything that is not the photo it claims to be. */
export function checkUpload(key: string, bytes: Uint8Array, contentType: string) {
  assertSafeKey(key);
  if (bytes.byteLength > MAX_UPLOAD_BYTES) {
    throw new StorageError("This photo is bigger than 5 MB. Please upload a smaller one.");
  }
  const extension = PHOTO_TYPES[contentType];
  const size = extension ? readSize(bytes) : undefined;
  if (!extension || size?.type !== extension) {
    throw new StorageError("Please upload a JPG, PNG or WEBP photo.");
  }
  // EXIF orientations 5 to 8 turn the photo on its side (phone portraits).
  const turned = (size.orientation ?? 1) >= 5;
  return {
    extension,
    width: turned ? size.height : size.width,
    height: turned ? size.width : size.height,
  };
}

function readSize(bytes: Uint8Array) {
  try {
    return imageSize(bytes);
  } catch {
    return undefined; // not an image, or cut off
  }
}
