// FR-INV-011: loads the client's first stock sheet as Draft products, then prints what it loaded and every
// row it refused. Uses .env.local (DATABASE_URL). Meant for a clean database: run it again after a reset.
//   npm run import:stock -- <sheet.xlsx>
// The sheet's first row holds the column names (any order, capitals ignored): Product name, Category,
// Fit, Price (LKR), Colour, Size, Quantity. The rows are checked and loaded by src/core/catalog/import.
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { readSheet } from "read-excel-file/node";

config({ path: fileURLToPath(new URL("../.env.local", import.meta.url)), quiet: true });
// After the env is loaded: the db client reads DATABASE_URL when it is first imported.
const { importProducts } = await import("../src/core/catalog/import");
const { formatLKR } = await import("../src/core/money");
const { db } = await import("../src/core/db");
type ImportRow = import("../src/core/catalog/import").ImportRow;

const COLUMNS = {
  name: ["product name"],
  category: ["category"],
  fit: ["fit"],
  price: ["price"], // also "Price (LKR)"
  colour: ["colour", "color"],
  size: ["size"],
  quantity: ["quantity"],
} satisfies Record<Exclude<keyof ImportRow, "row">, string[]>;
type Column = keyof typeof COLUMNS;

const file = process.argv[2];
if (!file) {
  console.error("Give the sheet: npm run import:stock -- <sheet.xlsx>");
  process.exit(1);
}

// The first sheet of the file, every row, so that a list index + 1 is the row number Excel shows.
const sheet = await readSheet(file);
const header = (sheet[0] ?? []).map((cell) =>
  String(cell ?? "")
    .trim()
    .toLowerCase(),
);
const index = {} as Record<Column, number>;
const missing: string[] = [];
for (const [column, names] of Object.entries(COLUMNS) as [Column, string[]][]) {
  const at = header.findIndex((h) => names.some((n) => h === n || h.startsWith(`${n} `)));
  if (at === -1) missing.push(names[0]);
  index[column] = at;
}
if (missing.length > 0) {
  console.error(`Row 1 must name the columns. Not found: ${missing.join(", ")}.`);
  process.exit(1);
}

const rows: ImportRow[] = sheet.slice(1).map((cells, i) => {
  const cell = (column: Column) => cells[index[column]] ?? null;
  return {
    row: i + 2,
    name: cell("name"),
    category: cell("category"),
    fit: cell("fit"),
    price: cell("price"),
    colour: cell("colour"),
    size: cell("size"),
    quantity: cell("quantity"),
  };
});

const before = await db.product.count();
if (before > 0) console.log(`Note: the database already has ${before} products. This run adds more.\n`);

const report = await importProducts(rows);

console.log(`Loaded ${report.loaded.length} products as Draft:`);
for (const p of report.loaded) {
  const rowsText = p.rows.length === 1 ? `row ${p.rows[0]}` : `rows ${p.rows.join(", ")}`;
  console.log(
    `  ${p.name} (${p.category}, ${p.fit}, ${formatLKR(p.price)}): ${p.variants} variants, ${p.pieces} pieces, ${rowsText}`,
  );
  if (p.notInSheet.length > 0)
    console.log(`    No row in the sheet, created with stock 0: ${p.notInSheet.join(", ")}`);
}

console.log(`\nFits created: ${report.fitsCreated.length > 0 ? report.fitsCreated.join(", ") : "none"}`);

console.log(`\nRefused ${report.refused.length} rows:`);
for (const r of report.refused)
  console.log(`  Row ${r.row}${r.product ? ` (${r.product})` : ""}: ${r.reason}`);

await db.$disconnect();
