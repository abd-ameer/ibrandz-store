// FR-CAT-012 (DEC-173, DEC-174): colour codes and SKUs. No server-only imports: the p2-06 import and the
// test fixtures use the same functions.

/**
 * The colour code of a new colour: the first 3 letters of its name in capitals, letters only, padded with X
 * ("COL" when the name has no letters). If this product already uses it, the last letter becomes 2, then 3.
 * Made again on a rename until the product is first published, then fixed (DEC-180).
 */
export function colourCode(name: string, taken: Iterable<string>): string {
  const letters = name
    .normalize("NFKD") // "É" is E plus an accent: keep the E
    .replace(/[^A-Za-z]/g, "")
    .toUpperCase();
  const base = letters ? letters.slice(0, 3).padEnd(3, "X") : "COL";
  const used = new Set(taken);
  let code = base;
  for (let n = 2; used.has(code); n++) code = `${base.slice(0, 2)}${n}`;
  return code;
}

/**
 * `{category code}-{4-digit product no}-{value codes}`, the values in OptionType.position order (colour, then
 * size). Stored on Variant.sku; only a colour rename before the first publish rewrites it (DEC-180).
 */
export function buildSku(
  categoryCode: string,
  productNo: number,
  values: readonly { code: string; typePosition: number }[],
): string {
  const codes = [...values].sort((a, b) => a.typePosition - b.typePosition).map((v) => v.code);
  return [categoryCode, String(productNo).padStart(4, "0"), ...codes].join("-");
}
