"use client";

import { useActionState } from "react";
import { Button } from "@/ui/button";
import { TextField } from "@/ui/text-field";
import { setThresholdAction, type ThresholdState } from "./actions";

// FR-ADM-007: one whole number for the whole store, 0 or more. The server checks it again.
export function ThresholdForm({ threshold }: { threshold: number }) {
  const [state, action, pending] = useActionState<ThresholdState, FormData>(setThresholdAction, {});
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <TextField
        id="low-stock-threshold"
        name="threshold"
        label="Low-stock threshold (units)"
        type="number"
        inputMode="numeric"
        min={0}
        step={1}
        required
        defaultValue={state.value ?? String(state.saved ?? threshold)}
        key={`threshold-${state.saved ?? ""}-${state.value ?? ""}`}
        error={state.error}
        className="w-full sm:w-64"
      />
      {state.saved !== undefined && !state.error && (
        <p role="status" className="text-label text-success" data-testid="threshold-saved">
          Saved. Variants with 1 to {state.saved} left now show as low stock.
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        Save
      </Button>
    </form>
  );
}
