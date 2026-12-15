"use client";

import { startTransition, useActionState, useId, useState, type FormEvent } from "react";
import type { ADJUST_REASONS } from "@/core/stock/adjust-reasons";
import { Button } from "@/ui/button";
import { Select } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { adjustStockAction, type AdjustState } from "./actions";

// Adjust stock for one variant (FR-INV-006): - and +, or type the new number; a reason is required and
// Other needs a note. The server checks everything again and refuses a decrease below 0.
export function StockRowForm({
  variantId,
  label,
  stock,
  reasons,
}: {
  variantId: string;
  label: string;
  stock: number;
  reasons: typeof ADJUST_REASONS;
}) {
  const id = useId();
  const [state, action, pending] = useActionState<AdjustState, FormData>(adjustStockAction, {});
  const [value, setValue] = useState(String(stock));
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  // When the saved stock changes (after Save, or a reload), start again from it.
  const [shown, setShown] = useState(stock);
  if (shown !== stock) {
    setShown(stock);
    setValue(String(stock));
    setReason("");
    setNote("");
  }

  const current = /^\d+$/.test(value.trim()) ? Number(value) : null;
  const step = (by: number) => setValue(String(Math.max(0, (current ?? stock) + by)));

  // Submitted by hand, so React does not reset the fields after an error.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  }

  const stockError = state.errors?.stock;
  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex flex-wrap items-end gap-4"
      aria-label={`Adjust stock: ${label}`}
    >
      <input type="hidden" name="variantId" value={variantId} />
      <input type="hidden" name="expectedStock" value={stock} />
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-stock`} className="text-label font-medium">
          New stock
        </label>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            className="h-12 w-12 shrink-0 px-0 text-[20px]"
            onClick={() => step(-1)}
            disabled={pending || (current ?? stock) <= 0}
            aria-label={`Take one off: ${label}`}
          >
            -
          </Button>
          <input
            id={`${id}-stock`}
            name="newStock"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={stockError ? true : undefined}
            aria-describedby={stockError ? `${id}-stock-error` : undefined}
            className={
              "h-12 w-20 rounded-sm bg-surface px-3 text-center text-input text-ink outline-1 outline-transparent " +
              "focus:outline-black " +
              (stockError ? "outline-error" : "")
            }
          />
          <Button
            variant="secondary"
            className="h-12 w-12 shrink-0 px-0 text-[20px]"
            onClick={() => step(1)}
            disabled={pending}
            aria-label={`Add one: ${label}`}
          >
            +
          </Button>
        </div>
        {stockError && (
          <p id={`${id}-stock-error`} className="text-label text-error">
            {stockError}
          </p>
        )}
      </div>
      <Select
        id={`${id}-reason`}
        name="reason"
        label="Reason"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        error={state.errors?.reason}
        className="w-full sm:w-64"
      >
        <option value="">Choose a reason</option>
        {reasons.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label}
          </option>
        ))}
      </Select>
      {reason === "OTHER" && (
        <Textarea
          id={`${id}-note`}
          name="note"
          label="Note (needed for Other)"
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          error={state.errors?.note}
          className="w-full"
        />
      )}
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        Save
      </Button>
      {state.error && (
        <p role="alert" className="w-full text-label text-error">
          {state.error}
        </p>
      )}
      {state.saved && !state.error && (
        <p role="status" className="w-full text-label">
          Saved: {state.saved.before} → {state.saved.after}
        </p>
      )}
    </form>
  );
}
