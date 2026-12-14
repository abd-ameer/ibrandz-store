"use client";

import { useActionState } from "react";
import { Button } from "@/ui/button";
import { TextField } from "@/ui/text-field";
import { addStaffAction, type AddStaffState } from "./actions";

// FR-ADM-002: name and email; the role is Store Manager. The invite email sets the password, never the Owner.
export function AddStaffForm() {
  const [state, action, pending] = useActionState<AddStaffState, FormData>(addStaffAction, {});
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <TextField
        id="staff-name"
        name="name"
        label="Name"
        autoComplete="off"
        required
        maxLength={100}
        defaultValue={state.values?.name}
        key={`name-${state.sentTo ?? state.values?.name ?? ""}`}
        error={state.errors?.name}
      />
      <TextField
        id="staff-email"
        name="email"
        type="email"
        label="Email"
        autoComplete="off"
        inputMode="email"
        required
        defaultValue={state.values?.email}
        key={`email-${state.sentTo ?? state.values?.email ?? ""}`}
        error={state.errors?.email}
      />
      {state.sentTo && (
        <p role="status" className="text-label text-success" data-testid="invite-sent">
          Invite sent to {state.sentTo}. The link works once and expires in 48 hours.
        </p>
      )}
      {state.error && (
        <p role="alert" className="text-label text-error">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Sending..." : "Send invite"}
      </Button>
    </form>
  );
}
