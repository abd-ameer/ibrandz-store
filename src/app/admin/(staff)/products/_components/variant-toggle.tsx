"use client";

import { useActionState } from "react";
import { Button } from "@/ui/button";
import { setVariantEnabledAction, type VariantState } from "../actions";

export function VariantToggle({
  variantId,
  label,
  enabled,
}: {
  variantId: string;
  label: string;
  enabled: boolean;
}) {
  const [state, action, pending] = useActionState<VariantState, FormData>(setVariantEnabledAction, {});
  const verb = enabled ? "Switch off" : "Switch on";
  return (
    <form action={action} className="flex shrink-0 flex-col items-end gap-1">
      <input type="hidden" name="variantId" value={variantId} />
      <input type="hidden" name="enabled" value={String(!enabled)} />
      <Button
        type="submit"
        variant="secondary"
        className="h-btn-sm px-4"
        disabled={pending}
        aria-label={`${verb}: ${label}`}
      >
        {verb}
      </Button>
      {state.error && (
        <p role="alert" className="max-w-40 text-right text-label text-error">
          {state.error}
        </p>
      )}
    </form>
  );
}
