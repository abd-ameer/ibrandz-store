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
};

export type LineChange = {
  lines: SaleLine[];
  /** "Only 2 in stock" when a quantity was capped at the box's stock. */
  notice: string | null;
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
  item: Omit<SaleLine, "quantity">,
  quantity: number,
  cap: boolean,
): LineChange {
  let wanted = Math.max(0, Math.floor(quantity));
  let notice: string | null = null;
  if (cap && wanted > item.stock) {
    wanted = item.stock;
    notice = onlyInStock(item.stock);
  }
  const index = lines.findIndex((l) => l.variantId === item.variantId);
  if (wanted === 0) {
    return { lines: lines.filter((l) => l.variantId !== item.variantId), notice };
  }
  const line = { ...item, quantity: wanted };
  if (index === -1) return { lines: [...lines, line], notice };
  return { lines: lines.map((l, i) => (i === index ? line : l)), notice };
}

/** Adds `by` (tap a box: 1; - and +: -1 or 1) to the variant's line, starting a line if there is none. */
export function addToLine(
  lines: SaleLine[],
  item: Omit<SaleLine, "quantity">,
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
