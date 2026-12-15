// FR-INV-003, FR-INV-004: the sale list rules the shared grid component runs in the browser.
import { describe, expect, it } from "vitest";
import { addToLine, refreshLineStock, setLineQuantity, totalPieces, type SaleLine } from "./sale-lines";

const blackM = { variantId: "v-black-m", name: "Linen Shirt: Black / M", stock: 2 };
const navy32 = { variantId: "v-navy-32", name: "Slim Chino: Navy / 32", stock: 5 };

describe("FR-INV-003 sale list", () => {
  it("FR-INV-003: tapping a box adds 1, tapping again adds another, other products join the same list", () => {
    let lines: SaleLine[] = [];
    lines = addToLine(lines, blackM, 1, true).lines;
    lines = addToLine(lines, blackM, 1, true).lines;
    lines = addToLine(lines, navy32, 1, true).lines;
    expect(lines.map((l) => [l.variantId, l.quantity])).toEqual([
      ["v-black-m", 2],
      ["v-navy-32", 1],
    ]);
    expect(totalPieces(lines)).toBe(3);
  });

  it("FR-INV-003: - takes one off and removes the line at 0; a typed quantity replaces it", () => {
    let lines = setLineQuantity([], navy32, 3, true).lines;
    lines = addToLine(lines, navy32, -1, true).lines;
    expect(lines[0].quantity).toBe(2);
    lines = setLineQuantity(lines, navy32, 4, true).lines;
    expect(lines[0].quantity).toBe(4);
    expect(addToLine(setLineQuantity([], navy32, 1, true).lines, navy32, -1, true).lines).toEqual([]);
  });

  it('FR-INV-003: a line over stock (no order or hold involved) is capped with "Only 2 in stock"', () => {
    let change = addToLine([], blackM, 1, true);
    change = addToLine(change.lines, blackM, 1, true);
    expect(change.notice).toBeNull();
    change = addToLine(change.lines, blackM, 1, true);
    expect(change.lines[0].quantity).toBe(2);
    expect(change.notice).toBe("Only 2 in stock");

    const typed = setLineQuantity([], blackM, 7, true);
    expect(typed.lines[0].quantity).toBe(2);
    expect(typed.notice).toBe("Only 2 in stock");
  });

  it('FR-INV-004: a box at 0 adds nothing and says "Only 0 in stock"', () => {
    const change = addToLine([], { ...blackM, stock: 0 }, 1, true);
    expect(change.lines).toEqual([]);
    expect(change.notice).toBe("Only 0 in stock");
  });

  it("FR-INV-007: without the cap (Receive stock) any quantity is kept", () => {
    expect(setLineQuantity([], { ...blackM, stock: 0 }, 12, false)).toEqual({
      lines: [{ ...blackM, stock: 0, quantity: 12 }],
      notice: null,
    });
  });

  it("FR-INV-003: a newer grid read updates the stock the cap uses", () => {
    const lines = setLineQuantity([], blackM, 2, true).lines;
    const refreshed = refreshLineStock(lines, new Map([["v-black-m", 1]]));
    expect(refreshed[0]).toMatchObject({ stock: 1, quantity: 2 });
    expect(addToLine(refreshed, refreshed[0], 0, true)).toMatchObject({ notice: "Only 1 in stock" });
  });
});
