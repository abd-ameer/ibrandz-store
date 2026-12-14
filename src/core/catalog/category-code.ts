// FR-CAT-012, DEC-173: the category code. Safe to import in client components (no server code).

export const CATEGORY_CODE_PATTERN = /^[A-Z]{3}$/;

/** The pre-filled code: the first 3 letters of the name in capitals, skipping anything not a letter. */
export function suggestCategoryCode(name: string): string {
  return name
    .replace(/[^A-Za-z]/g, "")
    .slice(0, 3)
    .toUpperCase();
}
