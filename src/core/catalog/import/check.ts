import "server-only";
import { db } from "../../db";
import { MAX_PRICE } from "../products";

// FR-INV-011 row checks (DEC-175, DEC-177). Works on plain rows, so the script and a later admin
// "Import from Excel" button (DEC-150: add-on, not built) can both call it. Reads only categories.

/** One cell as the Excel reader gives it. */
export type ImportCell = string | number | boolean | Date | null | undefined;

/** One sheet row. `row` is its number in the sheet, for the report. */
export type ImportRow = {
  row: number;
  name: ImportCell;
  category: ImportCell;
  fit: ImportCell;
  price: ImportCell;
  colour: ImportCell;
  size: ImportCell;
  quantity: ImportCell;
};

export type ImportVariant = { row: number; colour: string; size: string; quantity: number };

/** A product whose rows all passed. `fit` is as written in the sheet: the import finds or creates it. */
export type ImportProduct = {
  name: string;
  categoryId: string;
  category: string;
  fit: string;
  price: number;
  colours: string[]; // first spelling of each colour, in sheet order
  sizes: string[]; // as in the category's size list
  variants: ImportVariant[];
  rows: number[];
};

export type RefusedRow = { row: number; product: string; reason: string };

export type ImportCheck = { products: ImportProduct[]; refused: RefusedRow[] };

const MAX_QUANTITY = 2_147_483_647; // Variant.stock is a 32-bit integer

/** Text of a cell: trimmed, inner runs of spaces made one. Numbers as Excel shows them (32, not "32.0"). */
function text(cell: ImportCell): string {
  if (cell === null || cell === undefined) return "";
  return String(cell).trim().replace(/\s+/g, " ");
}

const key = (cell: ImportCell) => text(cell).toLowerCase();

/** A whole number from a cell, or why not. */
function whole(cell: ImportCell): number | "missing" | "not whole" {
  const raw = text(cell);
  if (!raw) return "missing";
  if (typeof cell === "number") return Number.isSafeInteger(cell) ? cell : "not whole";
  return /^-?\d+$/.test(raw) && Number.isSafeInteger(Number(raw)) ? Number(raw) : "not whole";
}

type Category = { id: string; name: string; sizes: string[] };

async function loadCategories(): Promise<Map<string, Category>> {
  const rows = await db.category.findMany({
    select: {
      id: true,
      name: true,
      nameLower: true,
      sizePreset: { select: { values: { select: { label: true }, orderBy: { position: "asc" } } } },
    },
  });
  return new Map(
    rows.map((c) => [
      c.nameLower,
      { id: c.id, name: c.name, sizes: c.sizePreset.values.map((v) => v.label) },
    ]),
  );
}

type Checked = {
  source: ImportRow;
  reasons: string[];
  category?: Category;
  price?: number;
  size?: string; // as in the size list
  quantity?: number;
};

/** The checks a row needs on its own (DEC-175). */
function checkRow(source: ImportRow, categories: Map<string, Category>): Checked {
  const reasons: string[] = [];
  const checked: Checked = { source, reasons };

  const name = text(source.name);
  if (!name) reasons.push("The product name is empty.");
  else if (name.length > 100) reasons.push("The product name is longer than 100 characters.");

  const categoryName = text(source.category);
  const category = categories.get(categoryName.toLowerCase());
  if (!categoryName) reasons.push("The category is empty.");
  else if (!category) reasons.push(`Category "${categoryName}" does not exist.`);
  checked.category = category;

  const fit = text(source.fit);
  if (!fit) reasons.push("The fit is empty.");
  else if (fit.length > 30) reasons.push("The fit is longer than 30 characters.");

  const price = whole(source.price);
  if (price === "missing") reasons.push("The price is missing.");
  else if (price === "not whole") reasons.push(`The price "${text(source.price)}" is not a whole number.`);
  else if (price <= 0) reasons.push("The price must be more than 0.");
  else if (price > MAX_PRICE) reasons.push("The price is too large.");
  else checked.price = price;

  const colour = text(source.colour);
  if (!colour) reasons.push("The colour is empty.");
  else if (colour.length > 40) reasons.push("The colour is longer than 40 characters.");

  const size = text(source.size);
  if (!size) reasons.push("The size is empty.");
  else if (category) {
    checked.size = category.sizes.find((s) => s.toLowerCase() === size.toLowerCase());
    if (!checked.size) reasons.push(`Size "${size}" is not in the ${category.name} size list.`);
  }

  const quantity = whole(source.quantity);
  if (quantity === "missing" || quantity === "not whole" || quantity < 0)
    reasons.push("The quantity must be a whole number of 0 or more.");
  else if (quantity > MAX_QUANTITY) reasons.push("The quantity is too large.");
  else checked.quantity = quantity;

  return checked;
}

/** The checks that compare a product's rows: same category, fit and price; no duplicate (DEC-175). */
function checkGroup(rows: Checked[]): void {
  const [first] = rows;
  const seen = new Map<string, number>();
  for (const r of rows) {
    const { source } = r;
    if (r !== first) {
      if (key(source.category) !== key(first.source.category))
        r.reasons.push(`The category differs from row ${first.source.row}.`);
      if (key(source.fit) !== key(first.source.fit))
        r.reasons.push(`The fit differs from row ${first.source.row}.`);
      const samePrice =
        r.price !== undefined && first.price !== undefined
          ? r.price === first.price
          : text(source.price) === text(first.source.price);
      if (!samePrice) r.reasons.push(`The price differs from row ${first.source.row}.`);
    }
    const variant = `${key(source.colour)}|${(r.size ?? text(source.size)).toLowerCase()}`;
    const earlier = seen.get(variant);
    if (earlier !== undefined)
      r.reasons.push(`Duplicate row: the same product, colour and size is on row ${earlier}.`);
    else seen.set(variant, source.row);
  }
}

const isEmpty = (r: ImportRow) =>
  [r.name, r.category, r.fit, r.price, r.colour, r.size, r.quantity].every((cell) => text(cell) === "");

/**
 * Checks sheet rows (FR-INV-011). Rows with the same product name, ignoring capitals and extra spaces, are
 * one product. If any row of a product is refused, all its rows are (DEC-177). Empty rows are skipped.
 * Writes nothing.
 */
export async function checkImportRows(rows: readonly ImportRow[]): Promise<ImportCheck> {
  const categories = await loadCategories();
  const groups = new Map<string, Checked[]>();
  const refused: RefusedRow[] = [];

  for (const source of rows) {
    if (isEmpty(source)) continue;
    const checked = checkRow(source, categories);
    const name = key(source.name);
    // A row without a name belongs to no product: it is refused on its own.
    if (!name) {
      refused.push({ row: source.row, product: "", reason: checked.reasons.join(" ") });
      continue;
    }
    groups.set(name, [...(groups.get(name) ?? []), checked]);
  }

  const products: ImportProduct[] = [];
  for (const group of groups.values()) {
    checkGroup(group);
    const product = text(group[0].source.name);
    const bad = group.filter((r) => r.reasons.length > 0).map((r) => r.source.row);
    if (bad.length > 0) {
      const others = `Not loaded because ${bad.length === 1 ? "row" : "rows"} ${bad.join(", ")} of this product ${bad.length === 1 ? "was" : "were"} refused.`;
      for (const r of group)
        refused.push({
          row: r.source.row,
          product,
          reason: r.reasons.length > 0 ? r.reasons.join(" ") : others,
        });
      continue;
    }

    const colours = new Map<string, string>(); // key -> first spelling
    for (const r of group)
      if (!colours.has(key(r.source.colour))) colours.set(key(r.source.colour), text(r.source.colour));
    const category = group[0].category!;
    const used = new Set(group.map((r) => r.size!));
    products.push({
      name: product,
      categoryId: category.id,
      category: category.name,
      fit: text(group[0].source.fit),
      price: group[0].price!,
      colours: [...colours.values()],
      sizes: category.sizes.filter((s) => used.has(s)),
      variants: group.map((r) => ({
        row: r.source.row,
        colour: colours.get(key(r.source.colour))!,
        size: r.size!,
        quantity: r.quantity!,
      })),
      rows: group.map((r) => r.source.row),
    });
  }

  refused.sort((a, b) => a.row - b.row);
  return { products, refused };
}
