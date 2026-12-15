"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import {
  acceptClash,
  addToLine,
  clashMessages,
  dropLine,
  onlyInStock,
  refreshLineStock,
  setLineQuantity,
  totalPieces,
  type ClashCheck,
  type GridSaveResult,
  type LineChange,
  type SaleLine,
} from "@/core/stock/sale-lines";
import type { StockGrid, StockGridCell, StockSearchResult } from "@/core/stock/stock-grid";
import { Button } from "@/ui/button";
import { TextField } from "@/ui/text-field";

// The shared stock screen of Record shop sale (FR-INV-003) and Receive stock (FR-INV-007): search a product by
// name or SKU (from 2 characters), a grid of its colours (rows) by sizes with the stock in each box, tap a box
// to add 1, and a list with - / + / typed quantity / remove for any number of products, saved with one button.
// Each screen passes its own server actions; they check the role and the stock again. `cap` (shop sale) stops a
// line at the box's stock with "Only N in stock"; `checkClash` (shop sale, FR-INV-004) first asks the server whether
// Paid orders or live holds own the missing pieces, and if so shows Keep for online order / Already sold in shop;
// `undo` (shop sale) adds Undo to the confirmation. Phone first: boxes wrap, never a sideways scroll, 44 px taps.

const SEARCH_MIN_CHARS = 2; // FR-INV-003; the server checks again
const SEARCH_DELAY_MS = 250;

export type StockGridPickerProps = {
  search: (q: string) => Promise<StockSearchResult[]>;
  loadGrid: (productId: string) => Promise<StockGrid | null>;
  save: (
    lines: { variantId: string; quantity: number; alreadySoldInShop?: boolean }[],
  ) => Promise<GridSaveResult>;
  /** Shop sale: a line cannot be more than the box's stock. */
  cap: boolean;
  /** Shop sale (FR-INV-004): who owns the pieces of a line over the stock; the server checks again on Save. */
  checkClash?: (variantId: string, quantity: number) => Promise<ClashCheck>;
  listTitle: string;
  saveLabel: string;
  /** Shop sale: Undo on the confirmation after Save (FR-INV-003); the server checks who and when. */
  undo?: (undoId: string) => Promise<GridSaveResult>;
};

export function StockGridPicker({
  search,
  loadGrid,
  save,
  cap,
  checkClash,
  listTitle,
  saveLabel,
  undo,
}: StockGridPickerProps) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<StockSearchResult[] | null>(null);
  const [grid, setGrid] = useState<StockGrid | null>(null);
  const [lines, setLines] = useState<SaleLine[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [undoId, setUndoId] = useState<string | null>(null);
  const [clash, setClash] = useState<Clash | null>(null);
  const [pending, startTransition] = useTransition();
  const latestQuery = useRef("");

  // Search as staff type, from 2 characters; only the newest answer is shown.
  useEffect(() => {
    const q = query.trim();
    latestQuery.current = q;
    if (q.length < SEARCH_MIN_CHARS) return;
    const timer = setTimeout(async () => {
      const found = await search(q);
      if (latestQuery.current === q) setResults(found);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query, search]);

  function showGrid(next: StockGrid | null) {
    setGrid(next);
    if (!next) return;
    const stock = new Map(
      next.rows.flatMap((r) =>
        r.cells.flatMap((c) => (c.variantId ? [[c.variantId, c.stock ?? 0] as const] : [])),
      ),
    );
    setLines((current) => refreshLineStock(current, stock));
  }

  function open(productId: string) {
    setResults(null);
    setError(null);
    startTransition(async () => showGrid(await loadGrid(productId)));
  }

  function change(next: LineChange, item: LineItem) {
    setLines(next.lines);
    setSaved(null);
    setUndoId(null);
    setError(null);
    if (next.over !== undefined && checkClash) {
      // Over the stock: an online order or hold may own the pieces (FR-INV-004). Ask before saying "Only N".
      setNotice(null);
      const wanted = next.over;
      startTransition(async () => {
        const check = await checkClash(item.variantId, wanted);
        const fresh = { ...item, stock: check.stock };
        if (check.owners.length > 0) {
          setClash({ item: fresh, wanted: Math.min(wanted, check.max), check });
          return;
        }
        setLines((current) => setLineQuantity(current, fresh, wanted, true).lines);
        setNotice(wanted > check.stock ? `${item.name}: ${onlyInStock(check.stock)}` : null);
      });
      return;
    }
    setNotice(next.notice ? `${item.name}: ${next.notice}` : null);
  }

  function tap(cell: StockGridCell) {
    if (!grid || !cell.variantId) return;
    const item = { variantId: cell.variantId, name: `${grid.name} ${cell.label}`, stock: cell.stock ?? 0 };
    change(addToLine(lines, item, 1, cap), item);
  }

  /** FR-INV-004: "Keep for online order" drops the line; "Already sold in shop" keeps it for the server to flag. */
  function choose(soldInShop: boolean) {
    if (!clash) return;
    const { item, wanted, check } = clash;
    setLines((current) =>
      soldInShop ? acceptClash(current, item, wanted, check.max) : dropLine(current, item.variantId),
    );
    setClash(null);
  }

  function submit() {
    if (lines.length === 0) return;
    setNotice(null);
    setError(null);
    setSaved(null);
    setUndoId(null);
    startTransition(async () => {
      const result = await save(
        lines.map((l) => ({
          variantId: l.variantId,
          quantity: l.quantity,
          ...(l.soldInShop ? { alreadySoldInShop: true } : {}),
        })),
      );
      if (result.ok) {
        setLines([]);
        setSaved(result.message);
        setUndoId(result.undoId ?? null);
      } else {
        setError(result.error);
      }
      // Show the stock as it is now, after the save or the refusal.
      if (grid) showGrid(await loadGrid(grid.id));
    });
  }

  function undoSaved() {
    if (!undo || !undoId) return;
    setNotice(null);
    setError(null);
    startTransition(async () => {
      const result = await undo(undoId);
      setUndoId(null);
      if (result.ok) {
        setSaved(result.message);
      } else {
        setSaved(null);
        setError(result.error);
      }
      if (grid) showGrid(await loadGrid(grid.id));
    });
  }

  const short = query.trim().length < SEARCH_MIN_CHARS;
  const shownResults = short ? null : results;
  const pieces = totalPieces(lines);
  const busy = pending || clash !== null;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <TextField
          id={`${id}-search`}
          label="Product name or SKU"
          type="search"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-describedby={`${id}-search-hint`}
        />
        <p id={`${id}-search-hint`} className="text-label text-grey-text">
          Type at least 2 characters. Draft products are included.
        </p>
        {shownResults && shownResults.length === 0 && <p className="text-body">No products match.</p>}
        {shownResults && shownResults.length > 0 && (
          <ul aria-label="Matching products" className="flex flex-col border-t border-line">
            {shownResults.map((p) => (
              <li key={p.id} className="border-b border-line">
                <button
                  type="button"
                  onClick={() => open(p.id)}
                  className="flex min-h-tap w-full items-center justify-between gap-4 py-2 text-left text-body hover:underline"
                >
                  <span className="min-w-0 break-words">{p.name}</span>
                  {p.draft && <span className="shrink-0 text-micro font-medium uppercase">Draft</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {grid && <Grid grid={grid} lines={lines} onTap={tap} disabled={busy} />}

      {clash && (
        <div
          role="alertdialog"
          aria-labelledby={`${id}-clash`}
          className="flex flex-col gap-4 border border-black p-4"
          data-testid="clash-prompt"
        >
          <div id={`${id}-clash`} className="flex flex-col gap-2">
            {clashMessages(clash.item.name, clash.check.owners).map((message) => (
              <p key={message} className="text-body">
                {message}
              </p>
            ))}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button onClick={() => choose(false)}>Keep for online order</Button>
            <Button variant="secondary" onClick={() => choose(true)}>
              Already sold in shop
            </Button>
          </div>
        </div>
      )}

      {notice && (
        <p role="status" className="text-body font-medium" data-testid="stock-grid-notice">
          {notice}
        </p>
      )}

      <section aria-labelledby={`${id}-list`} className="flex flex-col gap-4">
        <h2 id={`${id}-list`} className="text-body font-medium">
          {listTitle}
          {pieces > 0 && ` (${pieces} ${pieces === 1 ? "piece" : "pieces"})`}
        </h2>
        {lines.length === 0 ? (
          <p className="text-label text-grey-text">Nothing added yet.</p>
        ) : (
          <ul className="flex flex-col border-t border-line">
            {lines.map((line) => (
              <LineRow
                key={line.variantId}
                line={line}
                disabled={busy}
                onSet={(quantity) => change(setLineQuantity(lines, line, quantity, cap), line)}
                onAdd={(by) => change(addToLine(lines, line, by, cap), line)}
              />
            ))}
          </ul>
        )}
        <Button
          onClick={submit}
          disabled={busy || lines.length === 0}
          className="w-full sm:w-auto sm:self-start"
        >
          {saveLabel}
        </Button>
        {error && (
          <p role="alert" className="text-label text-error">
            {error}
          </p>
        )}
        {saved && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p role="status" className="text-body">
              {saved}
            </p>
            {undo && undoId && (
              <Button variant="secondary" onClick={undoSaved} disabled={pending}>
                Undo
              </Button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

type LineItem = Omit<SaleLine, "quantity" | "soldInShop">;

/** A line over the stock whose missing pieces Paid orders or live holds own (FR-INV-004), waiting for a choice. */
type Clash = { item: LineItem; wanted: number; check: ClashCheck };

/** Colours as rows; each row's boxes wrap on a phone, in the same size order. "-" is a switched-off box. */
function Grid({
  grid,
  lines,
  onTap,
  disabled,
}: {
  grid: StockGrid;
  lines: SaleLine[];
  onTap: (cell: StockGridCell) => void;
  disabled: boolean;
}) {
  const onList = new Map(lines.map((l) => [l.variantId, l.quantity]));
  return (
    <section aria-label={`Stock: ${grid.name}`} className="flex flex-col gap-4" data-testid="stock-grid">
      <h2 className="break-words text-body font-medium">{grid.name}</h2>
      {grid.rows.length === 0 || grid.sizes.length === 0 ? (
        <p className="text-body">This product has no sizes and colours yet.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {grid.rows.map((row) => (
            <div key={row.colour} role="group" aria-label={row.colour} className="flex flex-col gap-2">
              <p className="break-words text-label font-medium">{row.colour}</p>
              <ul className="flex flex-wrap gap-2">
                {row.cells.map((cell) => (
                  <li key={cell.size}>
                    <GridBox
                      cell={cell}
                      added={cell.variantId ? onList.get(cell.variantId) : undefined}
                      onTap={onTap}
                      disabled={disabled}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

const BOX = "flex h-14 w-14 flex-col items-center justify-center rounded-none border text-center";

function GridBox({
  cell,
  added,
  onTap,
  disabled,
}: {
  cell: StockGridCell;
  added: number | undefined;
  onTap: (cell: StockGridCell) => void;
  disabled: boolean;
}) {
  if (!cell.variantId) {
    return (
      <div
        className={`${BOX} border-line text-grey-text`}
        aria-label={`${cell.label}: switched off`}
        data-testid="grid-box"
      >
        <span className="text-micro uppercase">{cell.size}</span>
        <span className="text-body">-</span>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => onTap(cell)}
      disabled={disabled}
      aria-label={`Add one: ${cell.label}, ${cell.stock} in stock${added ? `, ${added} on the list` : ""}`}
      className={
        `${BOX} border-black hover:bg-surface disabled:cursor-not-allowed ` +
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black " +
        (added ? "bg-surface font-medium" : "bg-white")
      }
      data-testid="grid-box"
    >
      <span className="text-micro uppercase">{cell.size}</span>
      <span className="text-body">{cell.stock}</span>
    </button>
  );
}

/** One line: name, - / typed quantity / +, Remove. A typed number is used as soon as it is 1 or more (capped at once). */
function LineRow({
  line,
  disabled,
  onSet,
  onAdd,
}: {
  line: SaleLine;
  disabled: boolean;
  onSet: (quantity: number) => void;
  onAdd: (by: number) => void;
}) {
  const id = useId();
  // Only an unfinished entry (empty while typing) is kept here; any whole number goes to the list at once.
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <li className="flex flex-col gap-3 border-b border-line py-4" data-testid="sale-line">
      <p className="break-words text-body">{line.name}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          className="h-12 w-12 shrink-0 px-0 text-[20px]"
          onClick={() => onAdd(-1)}
          disabled={disabled}
          aria-label={`Take one off: ${line.name}`}
        >
          -
        </Button>
        <label htmlFor={`${id}-qty`} className="sr-only">
          Quantity: {line.name}
        </label>
        <input
          id={`${id}-qty`}
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={draft ?? String(line.quantity)}
          disabled={disabled}
          onChange={(e) => {
            const typed = e.target.value;
            if (/^\d+$/.test(typed) && Number(typed) >= 1) {
              setDraft(null);
              onSet(Number(typed));
            } else {
              setDraft(typed);
            }
          }}
          onBlur={() => setDraft(null)}
          className="h-12 w-20 rounded-sm bg-surface px-3 text-center text-input text-ink outline-1 outline-transparent focus:outline-black"
        />
        <Button
          variant="secondary"
          className="h-12 w-12 shrink-0 px-0 text-[20px]"
          onClick={() => onAdd(1)}
          disabled={disabled}
          aria-label={`Add one: ${line.name}`}
        >
          +
        </Button>
        <button
          type="button"
          onClick={() => onSet(0)}
          disabled={disabled}
          aria-label={`Remove: ${line.name}`}
          className="inline-flex min-h-tap min-w-tap items-center px-2 text-body underline disabled:opacity-30"
        >
          Remove
        </button>
      </div>
    </li>
  );
}
