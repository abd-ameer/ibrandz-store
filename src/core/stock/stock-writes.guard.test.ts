// FR-INV-001, FR-INV-002 (invariant 2): no code outside src/core/stock writes Variant.stock.
// A text check over the source, so it is a cheap tripwire, not a proof: it catches Prisma writes to a
// variant that set `stock`, `stock: { increment | decrement | set }` anywhere, and raw `UPDATE "Variant" SET stock`.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "..", "..", "..");
const SCAN = ["src", "prisma", "scripts", "e2e"];
const SKIP = [`src${sep}core${sep}stock${sep}`, `src${sep}core${sep}generated${sep}`, "node_modules"];
const EXT = /\.(ts|tsx|js|mjs|cjs)$/;

/** The text inside the bracket that opens at `open` (or the rest of the file if it never closes). */
function bracketed(src: string, open: number): string {
  const pairs: Record<string, string> = { "(": ")", "{": "}", "[": "]" };
  const stack: string[] = [];
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (pairs[c]) stack.push(pairs[c]);
    else if (c === stack[stack.length - 1]) {
      stack.pop();
      if (stack.length === 0) return src.slice(open, i + 1);
    }
  }
  return src.slice(open);
}

const STOCK_KEY = /(?<![\w.$])["']?stock["']?\s*:/;

/** Reasons the source writes Variant.stock. Empty when it does not. */
function stockWrites(src: string): string[] {
  const found: string[] = [];
  if (/(?<![\w.$])["']?stock["']?\s*:\s*\{\s*(increment|decrement|set|multiply|divide)\b/.test(src)) {
    found.push("stock: { increment | decrement | set }");
  }
  if (/UPDATE\s+"?Variant"?\s+SET\b[^;`]*?\bstock\b/i.test(src)) found.push('raw UPDATE "Variant" SET stock');
  for (const m of src.matchAll(/\.variant\.(update|updateMany|upsert|create|createMany)\s*\(/g)) {
    if (STOCK_KEY.test(bracketed(src, m.index + m[0].length - 1))) found.push(`variant.${m[1]} with stock`);
  }
  for (const m of src.matchAll(/(?<![\w.$])variants\s*:\s*\{/g)) {
    const block = bracketed(src, m.index + m[0].length - 1);
    if (/\b(create|createMany|update|updateMany|upsert)\s*:/.test(block) && STOCK_KEY.test(block)) {
      found.push("nested variants write with stock");
    }
  }
  return found;
}

function sourceFiles(): string[] {
  return SCAN.flatMap((dir) => {
    try {
      return readdirSync(join(ROOT, dir), { recursive: true, encoding: "utf8" }).map((f) => join(dir, f));
    } catch {
      return [];
    }
  }).filter((f) => EXT.test(f) && !SKIP.some((s) => f.includes(s)));
}

describe("FR-INV-001 only the stock service writes Variant.stock", () => {
  it("FR-INV-001: the guard spots each kind of stock write", () => {
    expect(stockWrites(`await tx.variant.update({ where: { id }, data: { stock: 5 } })`)).not.toEqual([]);
    expect(stockWrites(`db.variant.updateMany({ data: { stock: { decrement: 1 } } })`)).not.toEqual([]);
    expect(stockWrites('tx.$executeRaw`UPDATE "Variant" SET "stock" = 0`')).not.toEqual([]);
    expect(
      stockWrites(`db.product.create({ data: { variants: { create: [{ sku, stock: 3 }] } } })`),
    ).not.toEqual([]);
    // Reads, filters and other models' fields are fine.
    expect(
      stockWrites(`db.variant.findMany({ where: { stock: { gt: 0 } }, select: { stock: true } })`),
    ).toEqual([]);
    expect(stockWrites(`db.variant.update({ where: { id }, data: { enabled: false } })`)).toEqual([]);
    expect(stockWrites(`db.storeSettings.update({ data: { lowStockThreshold: 3 } })`)).toEqual([]);
  });

  it("FR-INV-001: no file outside src/core/stock writes Variant.stock", () => {
    const files = sourceFiles();
    expect(files.length).toBeGreaterThan(10);
    const offenders = files
      .map((f) => ({
        file: relative(ROOT, join(ROOT, f)),
        writes: stockWrites(readFileSync(join(ROOT, f), "utf8")),
      }))
      .filter((o) => o.writes.length > 0);
    expect(offenders, "Change stock only through applyStockMovement() in @/core/stock").toEqual([]);
  });
});
