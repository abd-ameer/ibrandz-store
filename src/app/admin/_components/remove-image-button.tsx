"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/ui/button";
import { ConfirmDialog } from "@/ui/confirm-dialog";

// Remove a photo or size chart: asks first, because the stored file is deleted.
export function RemoveImageButton({
  action,
  fields,
  label,
  title,
  message,
}: {
  action: (prev: { error?: string }, formData: FormData) => Promise<{ error?: string }>;
  fields: Record<string, string>; // sent with the action
  label: string; // accessible name, e.g. "Remove Black photo 1"
  title: string;
  message: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <div className="flex flex-col gap-1">
      <Button
        variant="secondary"
        className="h-btn-sm self-start px-4"
        disabled={pending}
        aria-label={label}
        onClick={() => dialog.current?.showModal()}
      >
        Remove
      </Button>
      <ConfirmDialog ref={dialog} title={title} message={message} confirmLabel="Remove" action={formAction}>
        {Object.entries(fields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
      </ConfirmDialog>
      {state.error && (
        <p role="alert" className="text-label text-error">
          {state.error}
        </p>
      )}
    </div>
  );
}
