// The list of lines on the Record shop sale screen (FR-INV-003, FR-INV-004) and the Receive stock screen
// (FR-INV-007): tap a box to add 1, - and +, a typed quantity, remove. No server-only code: the shared grid
// component runs these in the browser. The server checks the stock again when it saves (saveShopSale()).

export type SaleLine = {
  variantId: string;
  /** "Slim Chino: Navy / 32". */
  name: string;
  /** The box's stock when it was read from the grid. */
  stock: number;
  quantity: number;
  /**
   * Staff chose "Already sold in shop" (FR-INV-004): the line may go above the stock, up to `max` (the stock plus
   * the pieces of Paid orders and live holds the clash check found). Kept only while the line is over the stock.
   */
  soldInShop?: { max: number };
};

export type LineChange = {
  lines: SaleLine[];
  /** "Only 2 in stock" when a quantity was capped at the box's stock. */
  notice: string | null;
  /** With `cap`: the quantity staff asked for when it was capped, so the screen can check for a clash (FR-INV-004). */
  over?: number;
};

/** The words shown when a line is capped (FR-INV-004, no order or hold involved). */
export function onlyInStock(stock: number): string {
  return `Only ${stock} in stock`;
}

/**
 * Sets a line's quantity: 0 or less removes it. With `cap` (a shop sale), more than the box's stock is cut
 * down to the stock with "Only N in stock"; at stock 0 the line is not added at all.
 */
export function setLineQuantity(
  lines: SaleLine[],
  item: Omit<SaleLine, "quantity" | "soldInShop">,
  quantity: number,
  cap: boolean,
): LineChange {
  const index = lines.findIndex((l) => l.variantId === item.variantId);
  const soldInShop = index === -1 ? undefined : lines[index].soldInShop;
  const allowance = Math.max(item.stock, soldInShop?.max ?? 0);
  let wanted = Math.max(0, Math.floor(quantity));
  let notice: string | null = null;
  let over: number | undefined;
  if (cap && wanted > allowance) {
    over = wanted;
    wanted = allowance;
    notice = onlyInStock(item.stock);
  }
  if (wanted === 0) {
    return { lines: lines.filter((l) => l.variantId !== item.variantId), notice, over };
  }
  const line: SaleLine = {
    variantId: item.variantId,
    name: item.name,
    stock: item.stock,
    quantity: wanted,
    ...(soldInShop && wanted > item.stock ? { soldInShop } : {}),
  };
  if (index === -1) return { lines: [...lines, line], notice, over };
  return { lines: lines.map((l, i) => (i === index ? line : l)), notice, over };
}

/** Adds `by` (tap a box: 1; - and +: -1 or 1) to the variant's line, starting a line if there is none. */
export function addToLine(
  lines: SaleLine[],
  item: Omit<SaleLine, "quantity" | "soldInShop">,
  by: number,
  cap: boolean,
): LineChange {
  const current = lines.find((l) => l.variantId === item.variantId)?.quantity ?? 0;
  return setLineQuantity(lines, item, current + by, cap);
}

/** The stock a later grid read showed: kept on the lines so the cap uses the newest number. */
export function refreshLineStock(lines: SaleLine[], stockByVariant: Map<string, number>): SaleLine[] {
  return lines.map((l) => {
    const stock = stockByVariant.get(l.variantId);
    return stock === undefined ? l : { ...l, stock };
  });
}

/** All pieces on the list. */
export function totalPieces(lines: SaleLine[]): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}

/** What a screen's Save action returns to the grid component. `undoId`: the saved shop sale, for its Undo. */
export type GridSaveResult = { ok: true; message: string; undoId?: string } | { ok: false; error: string };

// ── Clash with an online order or hold (FR-INV-004) ──

/** Who loses a piece to the shop sale, newest first: live holds, then Paid (not packed) orders (DEC-187). */
export type ClashOwner =
  { kind: "hold"; quantity: number } | { kind: "order"; number: number; quantity: number };

/**
 * The answer of the clash check for one line: the stock now, the most the line may be with "Already sold in shop"
 * (`max`: the stock plus the owners' pieces) and the owners. No owners: the line is capped at the stock.
 */
export type ClashCheck = { stock: number; max: number; owners: ClashOwner[] };

/** "IB-100023" (FR-ORD-001). */
export function orderNumberLabel(number: number): string {
  return `IB-${number}`;
}

function listWords(words: string[]): string {
  return words.length <= 1 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

/** The FR-INV-004 messages for a line (one sentence for orders, one for holds), shown with the two buttons. */
export function clashMessages(name: string, owners: ClashOwner[]): string[] {
  const messages: string[] = [];
  const holds = owners.filter((o) => o.kind === "hold");
  const orders = owners.filter((o) => o.kind === "order");
  if (orders.length > 0) {
    const pieces = orders.reduce((sum, o) => sum + o.quantity, 0);
    const numbers = listWords(orders.map((o) => orderNumberLabel(o.number)));
    const one = orders.length === 1;
    messages.push(
      `${name} was sold online (${one ? "order" : "orders"} ${numbers}, not packed yet). ` +
        `Keep ${pieces === 1 ? "this piece" : "these pieces"} for ${one ? "that order" : "those orders"}?`,
    );
  }
  if (holds.length === 1) {
    messages.push(`${name}: A customer is paying for this online right now (up to 10 minutes).`);
  } else if (holds.length > 1) {
    messages.push(
      `${name}: ${holds.length} customers are paying for this online right now (up to 10 minutes).`,
    );
  }
  return messages;
}

/**
 * "Already sold in shop": the line takes the quantity staff asked for, up to `max` (FR-INV-004). The server
 * checks the owners again when it saves.
 */
export function acceptClash(
  lines: SaleLine[],
  item: Omit<SaleLine, "quantity" | "soldInShop">,
  quantity: number,
  max: number,
): SaleLine[] {
  const line: SaleLine = {
    variantId: item.variantId,
    name: item.name,
    stock: item.stock,
    quantity: Math.min(quantity, max),
    soldInShop: { max },
  };
  return lines.some((l) => l.variantId === item.variantId)
    ? lines.map((l) => (l.variantId === item.variantId ? line : l))
    : [...lines, line];
}

/** "Keep for online order": the line is not saved; the rest of the sale stays (FR-INV-004). */
export function dropLine(lines: SaleLine[], variantId: string): SaleLine[] {
  return lines.filter((l) => l.variantId !== variantId);
}
