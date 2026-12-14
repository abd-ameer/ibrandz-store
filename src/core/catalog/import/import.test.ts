import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestCategory, type TestCategory } from "../../test/category";
import { deleteTestProducts } from "../../test/product";
import { testDb } from "../../test/staff";
import { ensureColourType } from "../option-types";
import { checkImportRows, importProducts, type ImportRow } from ".";

// FR-INV-011: the first stock import, on the real Postgres.

const created: string[] = []; // product ids
const fits: string[] = []; // lower-case names of fits the import made
let tops: TestCategory;
let waist: TestCategory;
let fit: string; // an existing fit name

beforeAll(async () => {
  await ensureColourType(testDb());
  tops = await createTestCategory({ sizeList: "Tops" });
  waist = await createTestCategory({ sizeList: "Waist" });
  fit = `Fit ${randomBytes(4).toString("hex")}`;
  await testDb().fit.create({ data: { name: fit, nameLower: fit.toLowerCase() } });
  fits.push(fit.toLowerCase());
});

afterAll(async () => {
  await deleteTestProducts(created);
  // The categories were made here, not by createTestProduct(), so remove them after their products.
  await testDb().category.deleteMany({ where: { id: { in: [tops.id, waist.id] } } });
  await testDb().fit.deleteMany({ where: { nameLower: { in: fits } } });
});

const tag = () => randomBytes(4).toString("hex");

let nextRow = 2;
/** A good row; `over` replaces any cell. */
function row(over: Partial<ImportRow> = {}): ImportRow {
  return {
    row: nextRow++,
    name: "Product",
    category: tops.name,
    fit,
    price: 2490,
    colour: "Black",
    size: "M",
    quantity: 4,
    ...over,
  };
}

async function load(rows: ImportRow[]) {
  const report = await importProducts(rows);
  created.push(...report.loaded.map((p) => p.id));
  return report;
}

function variantsOf(productId: string) {
  return testDb().variant.findMany({
    where: { productId },
    include: {
      movements: true,
      optionValues: {
        include: { optionValue: { include: { productOption: { include: { optionType: true } } } } },
      },
    },
  });
}

const labelOf = (v: Awaited<ReturnType<typeof variantsOf>>[number]) =>
  v.optionValues
    .map((o) => o.optionValue)
    .sort((a, b) => a.productOption.optionType.position - b.productOption.optionType.position)
    .map((o) => o.label)
    .join(" / ");

describe("FR-INV-011 import", () => {
  it("FR-INV-011: a good sheet makes Draft products, one variant per colour and size, with SKUs and stock equal to the quantity", async () => {
    const shirt = `Linen Shirt ${tag()}`;
    const pants = `Chino ${tag()}`;
    const report = await load([
      row({ name: shirt, colour: "Black", size: "M", quantity: 4 }),
      // Same product: names match ignoring capitals and extra spaces; the category ignoring capitals too.
      row({
        name: `  ${shirt.toUpperCase().replace(" ", "   ")} `,
        category: tops.name.toUpperCase(),
        colour: "Black",
        size: "l",
        quantity: 2,
      }),
      row({ name: shirt, colour: "Light Blue", size: "M", quantity: 0 }),
      row({ name: shirt, colour: "light blue", size: "L", quantity: "1" }),
      row({ name: pants, category: waist.name, price: "3200", colour: "Navy", size: 32, quantity: 5 }),
    ]);

    expect(report.refused).toEqual([]);
    expect(report.fitsCreated).toEqual([]);
    expect(report.loaded.map((p) => [p.name, p.variants, p.pieces, p.switchedOff])).toEqual([
      [shirt, 4, 7, []],
      [pants, 1, 5, []],
    ]);

    const [shirtId, pantsId] = report.loaded.map((p) => p.id);
    const product = await testDb().product.findUniqueOrThrow({ where: { id: shirtId } });
    expect(product).toMatchObject({ name: shirt, status: "DRAFT", price: 2490, categoryId: tops.id });

    const variants = await variantsOf(shirtId);
    const stock = Object.fromEntries(variants.map((v) => [labelOf(v), [v.stock, v.enabled]]));
    expect(stock).toEqual({
      "Black / M": [4, true],
      "Black / L": [2, true],
      "Light Blue / M": [0, true],
      "Light Blue / L": [1, true],
    });
    const no = String(product.productNo).padStart(4, "0");
    expect(variants.map((v) => v.sku).sort()).toEqual(
      [
        `${tops.code}-${no}-BLA-L`,
        `${tops.code}-${no}-BLA-M`,
        `${tops.code}-${no}-LIG-L`,
        `${tops.code}-${no}-LIG-M`,
      ].sort(),
    );

    const [chino] = await variantsOf(pantsId);
    expect([labelOf(chino), chino.stock]).toEqual(["Navy / 32", 5]);
    expect(await testDb().product.findUniqueOrThrow({ where: { id: pantsId } })).toMatchObject({
      price: 3200,
    });
  });

  it("FR-INV-011: each variant has one INITIAL_IMPORT movement with staff null; quantity 0 makes no movement", async () => {
    const name = `Tee ${tag()}`;
    const report = await load([
      row({ name, size: "S", quantity: 3 }),
      row({ name, size: "M", quantity: 0 }),
      row({ name, size: "XL", quantity: 7 }),
    ]);
    const variants = await variantsOf(report.loaded[0].id);
    const moves = Object.fromEntries(
      variants.map((v) => [
        labelOf(v),
        v.movements.map((m) => ({ ...m, ...{ id: undefined, variantId: undefined, createdAt: undefined } })),
      ]),
    );
    expect(moves["Black / M"]).toEqual([]);
    for (const [label, quantity] of [
      ["Black / S", 3],
      ["Black / XL", 7],
    ] as const) {
      expect(moves[label]).toHaveLength(1);
      expect(moves[label][0]).toMatchObject({
        change: quantity,
        stockBefore: 0,
        stockAfter: quantity,
        reason: "INITIAL_IMPORT",
        staffId: null,
      });
    }
  });

  it("FR-INV-011 (DEC-177): unknown category, missing price, size outside the size list and a duplicate row are each reported with the row number and reason and none of that product's rows are loaded", async () => {
    const names = {
      category: `A ${tag()}`,
      price: `B ${tag()}`,
      size: `C ${tag()}`,
      dup: `D ${tag()}`,
      good: `E ${tag()}`,
    };
    const rows = [
      row({ name: names.category, size: "S" }),
      row({ name: names.category, category: "No such category", size: "M" }),
      row({ name: names.price, size: "S", price: null }),
      row({ name: names.price, size: "M", price: null }),
      row({ name: names.size, size: "S" }),
      row({ name: names.size, size: "5XL" }),
      row({ name: names.dup, colour: "Black", size: "M" }),
      row({ name: names.dup, colour: "BLACK", size: "m" }),
      row({ name: names.good }),
    ];
    const [cat1, cat2, price1, price2, size1, size2, dup1, dup2] = rows.map((r) => r.row);
    const report = await load(rows);

    expect(report.loaded.map((p) => p.name)).toEqual([names.good]);
    const reasons = Object.fromEntries(report.refused.map((r) => [r.row, r.reason]));
    expect(Object.keys(reasons).map(Number)).toEqual([cat1, cat2, price1, price2, size1, size2, dup1, dup2]);
    expect(reasons[cat2]).toContain('Category "No such category" does not exist.');
    expect(reasons[cat1]).toBe(`Not loaded because row ${cat2} of this product was refused.`);
    expect(reasons[price1]).toContain("The price is missing.");
    expect(reasons[price2]).toContain("The price is missing.");
    expect(reasons[size2]).toBe(`Size "5XL" is not in the ${tops.name} size list.`);
    expect(reasons[size1]).toBe(`Not loaded because row ${size2} of this product was refused.`);
    expect(reasons[dup2]).toBe(`Duplicate row: the same product, colour and size is on row ${dup1}.`);
    expect(reasons[dup1]).toBe(`Not loaded because row ${dup2} of this product was refused.`);
    expect(report.refused.find((r) => r.row === size2)?.product).toBe(names.size);

    const saved = await testDb().product.count({
      where: { name: { in: [names.category, names.price, names.size, names.dup] } },
    });
    expect(saved).toBe(0);
  });

  it("FR-INV-011 (DEC-177): a product whose M row has price 0 loads none of its rows and the report lists every row", async () => {
    const name = `Polo ${tag()}`;
    const rows = [row({ name, size: "S" }), row({ name, size: "M", price: 0 }), row({ name, size: "L" })];
    const report = await load(rows);
    expect(report.loaded).toEqual([]);
    expect(report.refused.map((r) => r.row)).toEqual(rows.map((r) => r.row));
    expect(report.refused[1].reason).toContain("The price must be more than 0.");
    expect(await testDb().product.count({ where: { name } })).toBe(0);
  });

  it("FR-INV-011: checkImportRows() works without the script or a file (called on plain rows)", async () => {
    const good = `Plain ${tag()}`;
    const bad = `Plain bad ${tag()}`;
    const rows = [
      row({ name: good, colour: "Navy", size: "L", quantity: 2 }),
      row({ name: good, colour: "Navy", size: "S", quantity: 1 }),
      row({ name: bad, quantity: -1 }),
      {
        row: 99,
        name: null,
        category: "",
        fit: undefined,
        price: null,
        colour: null,
        size: null,
        quantity: null,
      },
    ];
    const check = await checkImportRows(rows);

    expect(check.products).toEqual([
      {
        name: good,
        categoryId: tops.id,
        category: tops.name,
        fit,
        price: 2490,
        colours: ["Navy"],
        sizes: ["S", "L"],
        variants: [
          { row: rows[0].row, colour: "Navy", size: "L", quantity: 2 },
          { row: rows[1].row, colour: "Navy", size: "S", quantity: 1 },
        ],
        rows: [rows[0].row, rows[1].row],
      },
    ]);
    // The empty row is skipped.
    expect(check.refused).toEqual([
      { row: rows[2].row, product: bad, reason: "The quantity must be a whole number of 0 or more." },
    ]);
    expect(await testDb().product.count({ where: { name: { in: [good, bad] } } })).toBe(0);
  });

  it('FR-INV-011 (DEC-176): fit "oversized" with no such fit creates it once; a second product with "Oversized" reuses it; the report lists it', async () => {
    const fitName = `oversized ${tag()}`;
    fits.push(fitName);
    const report = await load([
      row({ name: `Graphic ${tag()}`, fit: fitName }),
      row({ name: `Boxy ${tag()}`, fit: fitName.replace("o", "O") }),
    ]);

    expect(report.fitsCreated).toEqual([fitName]);
    const made = await testDb().fit.findMany({ where: { nameLower: fitName } });
    expect(made).toHaveLength(1);
    expect(made[0].name).toBe(fitName);
    const products = await testDb().product.findMany({
      where: { id: { in: report.loaded.map((p) => p.id) } },
    });
    expect(products.map((p) => p.fitId)).toEqual([made[0].id, made[0].id]);
    expect(report.loaded.map((p) => p.fit)).toEqual([fitName, fitName]);
  });

  it("FR-INV-011 (DEC-175): price 0, a name over 100 characters, an empty colour and a category that doesn't exist are each refused", async () => {
    const long = `Long ${"x".repeat(100)}`;
    const rows = [
      row({ name: `Zero ${tag()}`, price: 0 }),
      row({ name: long }),
      row({ name: `No colour ${tag()}`, colour: "   " }),
      row({ name: `No category ${tag()}`, category: `Missing ${tag()}` }),
      row({ name: `Half price ${tag()}`, price: 2490.5 }),
      row({ name: `Rs price ${tag()}`, price: "Rs 2490" }),
      row({ name: `Neg qty ${tag()}`, quantity: -2 }),
      row({ name: `Frac qty ${tag()}`, quantity: 1.5 }),
    ];
    const check = await checkImportRows(rows);
    expect(check.products).toEqual([]);
    expect(check.refused.map((r) => [r.row, r.reason])).toEqual([
      [rows[0].row, "The price must be more than 0."],
      [rows[1].row, "The product name is longer than 100 characters."],
      [rows[2].row, "The colour is empty."],
      [rows[3].row, `Category "${String(rows[3].category)}" does not exist.`],
      [rows[4].row, 'The price "2490.5" is not a whole number.'],
      [rows[5].row, 'The price "Rs 2490" is not a whole number.'],
      [rows[6].row, "The quantity must be a whole number of 0 or more."],
      [rows[7].row, "The quantity must be a whole number of 0 or more."],
    ]);
  });

  it("FR-INV-011 (DEC-175): a row whose category, fit or price differs from the product's first row refuses the product", async () => {
    const name = `Mixed ${tag()}`;
    const rows = [
      row({ name, size: "S" }),
      row({ name, size: "M", category: waist.name }),
      row({ name, size: "L", fit: `Other ${tag()}` }),
      row({ name, size: "XL", price: 2990 }),
    ];
    const check = await checkImportRows(rows);
    expect(check.products).toEqual([]);
    const first = rows[0].row;
    expect(check.refused.map((r) => r.reason)).toEqual([
      `Not loaded because rows ${rows[1].row}, ${rows[2].row}, ${rows[3].row} of this product were refused.`,
      // Size M is not in the waist list either.
      `Size "M" is not in the ${waist.name} size list. The category differs from row ${first}.`,
      `The fit differs from row ${first}.`,
      `The price differs from row ${first}.`,
    ]);
  });

  it("FR-INV-011 (DEC-183): rows for Black / M and White / L only make four variants; Black / L and White / M are switched off, so not shown on the site, and the report lists them", async () => {
    const name = `Gappy ${tag()}`;
    const report = await load([
      row({ name, colour: "Black", size: "M", quantity: 2 }),
      row({ name, colour: "White", size: "L", quantity: 3 }),
    ]);
    expect(report.loaded[0].variants).toBe(4);
    expect(report.loaded[0].switchedOff.sort()).toEqual(["Black / L", "White / M"]);
    const variants = await variantsOf(report.loaded[0].id);
    // [stock, switched on, movements]. A switched-off variant is hidden on the site (FR-CAT-006).
    const state = Object.fromEntries(
      variants.map((v) => [labelOf(v), [v.stock, v.enabled, v.movements.length]]),
    );
    expect(state).toEqual({
      "Black / M": [2, true, 1],
      "Black / L": [0, false, 0],
      "White / M": [0, false, 0],
      "White / L": [3, true, 1],
    });
  });

  it("FR-INV-011 (DEC-183): a row for White / M with quantity 0 stays switched on with stock 0", async () => {
    const name = `Sold out ${tag()}`;
    const report = await load([
      row({ name, colour: "White", size: "M", quantity: 0 }),
      row({ name, colour: "White", size: "L", quantity: 3 }),
    ]);
    expect(report.loaded[0].switchedOff).toEqual([]);
    const variants = await variantsOf(report.loaded[0].id);
    const state = Object.fromEntries(
      variants.map((v) => [labelOf(v), [v.stock, v.enabled, v.movements.length]]),
    );
    expect(state).toEqual({ "White / M": [0, true, 0], "White / L": [3, true, 1] });
  });
});
