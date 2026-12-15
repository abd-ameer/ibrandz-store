"use client";

import { useActionState } from "react";
import { Button } from "@/ui/button";
import { notifyMeAction, type NotifyMeState } from "./notify-me-actions";

// FR-MKT-001, DES (11 §6.9): replaces the Add to cart button for a sold-out size. The box is never pre-ticked
// (DEC-096). After sending the form is replaced by one line, no pop-up (DEC-099). Email keyboard, 16 px field,
// error under the field (FR-MKT-001 rule 7).
export function NotifyMeForm({ variantId }: { variantId: string }) {
  const [state, action, pending] = useActionState<NotifyMeState, FormData>(notifyMeAction, {});

  if (state.message) {
    return (
      <p role="status" data-testid="notify-me-done" className="text-ui">
        {state.message}
      </p>
    );
  }
  return (
    <form action={action} noValidate data-testid="notify-me-form" className="flex flex-col gap-3">
      <input type="hidden" name="variantId" value={variantId} />
      <p id="notify-me-intro" className="text-ui">
        This size is sold out. Get an email when it&apos;s back.
      </p>
      <div className="flex flex-col gap-2">
        <label htmlFor="notify-me-email" className="sr-only">
          Email address
        </label>
        <input
          id="notify-me-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="Your email"
          defaultValue={state.email}
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "notify-me-error" : "notify-me-intro"}
          className={
            "h-12 w-full rounded-sm bg-surface px-3 text-input text-ink outline-1 outline-transparent " +
            "focus:outline-black " +
            (state.error ? "outline-error" : "")
          }
        />
        {state.error && (
          <p id="notify-me-error" role="alert" className="text-label text-error">
            {state.error}
          </p>
        )}
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-ui">
        <input
          type="checkbox"
          name="joinNewsletter"
          defaultChecked={state.joinNewsletter ?? false}
          className="size-5 shrink-0 accent-black"
        />
        Also send me new drops and arrivals
      </label>
      <Button type="submit" fullWidth disabled={pending}>
        Notify me
      </Button>
    </form>
  );
}
