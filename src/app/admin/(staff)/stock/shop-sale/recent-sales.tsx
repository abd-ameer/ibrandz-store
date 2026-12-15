"use client";

import { useState, useTransition } from "react";
import type { GridSaveResult } from "@/core/stock/sale-lines";
import { Button } from "@/ui/button";

// "Last 10 minutes" (FR-INV-003, DEC-188): the shop sales that can still be undone, each with Undo. The page
// lists only the staff member's own sales, or everyone's for the Owner; the Undo action checks again.

export type RecentSaleRow = {
  id: string;
  savedAt: string; // "14:05"
  undoUntil: string; // "14:15"
  savedBy: string;
  pieces: number;
  lines: { name: string; quantity: number }[];
};

export function RecentSales({
  sales,
  showSaver,
  undo,
}: {
  sales: RecentSaleRow[];
  showSaver: boolean;
  undo: (id: string) => Promise<GridSaveResult>;
}) {
  const [pending, startTransition] = useTransition();
  const [answer, setAnswer] = useState<GridSaveResult | null>(null);

  function undoSale(id: string) {
    setAnswer(null);
    startTransition(async () => setAnswer(await undo(id)));
  }

  return (
    <section aria-labelledby="recent-sales" className="flex flex-col gap-4" data-testid="recent-sales">
      <div className="flex flex-col gap-1">
        <h2 id="recent-sales" className="text-body font-medium">
          Last 10 minutes
        </h2>
        <p className="text-label text-grey-text">
          {showSaver ? "Sales by all staff" : "Your sales"} that can still be undone. After 10 minutes,
          correct the stock with Adjust stock.
        </p>
      </div>
      {answer && (
        <p
          role={answer.ok ? "status" : "alert"}
          className={answer.ok ? "text-body" : "text-label text-error"}
          data-testid="recent-sales-answer"
        >
          {answer.ok ? answer.message : answer.error}
        </p>
      )}
      {sales.length === 0 ? (
        <p className="text-label text-grey-text">No sales to undo.</p>
      ) : (
        <ul className="flex flex-col border-t border-line">
          {sales.map((sale) => (
            <li
              key={sale.id}
              className="flex flex-col gap-3 border-b border-line py-4 sm:flex-row sm:items-start sm:justify-between"
              data-testid="recent-sale"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-body font-medium">
                  {sale.savedAt}
                  {showSaver && ` · ${sale.savedBy}`} · {sale.pieces} {sale.pieces === 1 ? "piece" : "pieces"}
                </p>
                <ul className="flex flex-col text-label">
                  {sale.lines.map((line) => (
                    <li key={line.name} className="break-words">
                      {line.quantity} × {line.name}
                    </li>
                  ))}
                </ul>
                <p className="text-label text-grey-text">Undo until {sale.undoUntil}</p>
              </div>
              <Button
                variant="secondary"
                onClick={() => undoSale(sale.id)}
                disabled={pending}
                aria-label={`Undo sale of ${sale.savedAt}${showSaver ? ` by ${sale.savedBy}` : ""}`}
                className="w-full shrink-0 sm:w-auto"
              >
                Undo
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
