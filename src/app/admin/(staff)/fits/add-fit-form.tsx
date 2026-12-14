"use client";

import { useActionState } from "react";
import { Button } from "@/ui/button";
import { TextField } from "@/ui/text-field";
import { addFitAction, type AddFitState } from "./actions";

// FR-CAT-010: a new fit value.
export function AddFitForm() {
  const [state, action, pending] = useActionState<AddFitState, FormData>(addFitAction, {});
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      {/* The form is reset after each submit: empty after an add, the typed name after a refusal. */}
      <TextField
        id="fit-name"
        name="name"
        label="Name"
        autoComplete="off"
        required
        maxLength={30}
        defaultValue={state.value ?? ""}
        error={state.error}
      />
      {state.added && (
        <p role="status" className="text-label text-success" data-testid="fit-added">
          Added {state.added.name}.
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Saving..." : "Add fit"}
      </Button>
    </form>
  );
}
