// FR-INV-003, FR-INV-004: the sale list rules the shared grid component runs in the browser.
import { describe, expect, it } from "vitest";
import {
  acceptClash,
  addToLine,
  clashMessages,
  dropLine,
  refreshLineStock,
  setLineQuantity,
  totalPieces,
  type SaleLine,
} from "./sale-lines";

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

describe("FR-INV-004 clash on the sale list", () => {
  it("FR-INV-004: a capped line says which quantity was asked for, so the screen can check for an online order", () => {
    const change = addToLine(setLineQuantity([], blackM, 2, true).lines, blackM, 1, true);
    expect(change).toMatchObject({ over: 3, notice: "Only 2 in stock" });
    expect(change.lines[0].quantity).toBe(2);
    expect(addToLine([], blackM, 1, true).over).toBeUndefined();
    expect(setLineQuantity([], blackM, 9, false).over).toBeUndefined();
  });

  it('FR-INV-004: "Already sold in shop" lets the line go up to the owners\' pieces; "Keep for online order" drops it', () => {
    const atZero = { ...blackM, stock: 0 };
    let lines = acceptClash(addToLine([], navy32, 1, true).lines, atZero, 1, 2);
    expect(lines[1]).toEqual({ ...atZero, quantity: 1, soldInShop: { max: 2 } });
    // + up to max needs no new check; one more is over again.
    const more = addToLine(lines, lines[1], 1, true);
    expect(more.over).toBeUndefined();
    expect(more.lines[1]).toMatchObject({ quantity: 2, soldInShop: { max: 2 } });
    expect(addToLine(more.lines, more.lines[1], 1, true)).toMatchObject({ over: 3 });
    // Back within the stock: no longer a clash line.
    lines = acceptClash([], blackM, 3, 3);
    expect(setLineQuantity(lines, lines[0], 2, true).lines[0].soldInShop).toBeUndefined();

    expect(dropLine(more.lines, atZero.variantId).map((l) => l.variantId)).toEqual(["v-navy-32"]);
  });

  it("FR-INV-004 (DEC-187): the message names each order that loses a piece, and a hold gets its own sentence", () => {
    expect(
      clashMessages("Black / M", [
        { kind: "order", number: 100023, quantity: 1 },
        { kind: "order", number: 100020, quantity: 1 },
      ]),
    ).toEqual([
      "Black / M was sold online (orders IB-100023 and IB-100020, not packed yet). Keep these pieces for those orders?",
    ]);
    expect(clashMessages("Black / M", [{ kind: "order", number: 100023, quantity: 2 }])).toEqual([
      "Black / M was sold online (order IB-100023, not packed yet). Keep these pieces for that order?",
    ]);
    expect(clashMessages("Black / M", [{ kind: "hold", quantity: 1 }])).toEqual([
      "Black / M: A customer is paying for this online right now (up to 10 minutes).",
    ]);
  });
});
