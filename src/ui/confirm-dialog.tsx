"use client";

import { useId, type ReactNode, type Ref } from "react";
import { Button } from "./button";

// "Are you sure?" box for an action that cannot be undone. Styled like the drawer (11 §6.4): white,
// --overlay backdrop, closes on Escape and on a tap outside. Open it with ref.current.showModal(), which
// focuses Cancel. The server still checks everything; this only guards against a mis-tap.
export type ConfirmDialogProps = {
  ref: Ref<HTMLDialogElement>;
  title: string;
  message: string;
  confirmLabel: string;
  action: (formData: FormData) => void;
  children?: ReactNode; // hidden inputs sent with the action
};

export function ConfirmDialog({ ref, title, message, confirmLabel, action, children }: ConfirmDialogProps) {
  const titleId = useId();
  const messageId = useId();
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={messageId}
      // A click whose target is the dialog itself landed on the backdrop.
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="m-auto w-[calc(100%-2*var(--gutter))] max-w-sm bg-white p-0 text-ink backdrop:bg-(--overlay)"
    >
      <div className="flex flex-col gap-4 p-gutter">
        <h2 id={titleId} className="text-section font-medium uppercase">
          {title}
        </h2>
        <p id={messageId} className="whitespace-pre-line break-words text-body">
          {message}
        </p>
        <form
          action={action}
          onSubmit={(e) => e.currentTarget.closest("dialog")?.close()}
          className="flex flex-wrap justify-end gap-2"
        >
          {children}
          <Button
            variant="secondary"
            className="h-btn-sm px-4"
            onClick={(e) => e.currentTarget.closest("dialog")?.close()}
          >
            Cancel
          </Button>
          <Button type="submit" className="h-btn-sm px-4">
            {confirmLabel}
          </Button>
        </form>
      </div>
    </dialog>
  );
}
