// The photo rules of FR-CAT-008. No imports: the upload field in the browser uses them too.

/** Max 5 MB each. */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** JPG, PNG or WEBP. Content type to file extension. */
export const PHOTO_TYPES: Record<string, "jpg" | "png" | "webp"> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
