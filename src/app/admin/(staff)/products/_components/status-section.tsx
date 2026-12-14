"use client";

import { useActionState, useRef, type ReactNode } from "react";
import { Button } from "@/ui/button";
import { ConfirmDialog } from "@/ui/confirm-dialog";
import { setPublishedAction, type PublishState } from "../actions";

// Draft and Published (FR-CAT-011). Publish needs no confirm; Hide (back to Draft) asks first (DEC-179).
// There is no Delete action (CR-016). The server checks the role and the photo rule (FR-CAT-008).
export function StatusSection({
  productId,
  published,
  children,
}: {
  productId: string;
  published: boolean;
  children?: ReactNode; // the "No photos" notes
}) {
  const [state, action, pending] = useActionState<PublishState, FormData>(setPublishedAction, {});
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <section aria-labelledby="status-heading" className="flex flex-col gap-3">
      <h2 id="status-heading" className="text-section font-medium uppercase">
        Status
      </h2>
      <p className="text-body" data-testid="product-status">
        {published ? "Published: on the website." : "Draft: not on the website."}
      </p>
      {children}
      {published ? (
        <>
          <Button
            variant="secondary"
            className="self-start"
            disabled={pending}
            onClick={() => dialog.current?.showModal()}
          >
            Hide
          </Button>
          <ConfirmDialog
            ref={dialog}
            title="Hide product"
            message="This takes it off the website. Continue?"
            confirmLabel="Hide"
            action={action}
          >
            <input type="hidden" name="productId" value={productId} />
            <input type="hidden" name="publish" value="false" />
          </ConfirmDialog>
        </>
      ) : (
        <form action={action}>
          <input type="hidden" name="productId" value={productId} />
          <input type="hidden" name="publish" value="true" />
          <Button type="submit" disabled={pending}>
            Publish
          </Button>
        </form>
      )}
      {state.error && (
        <p role="alert" className="break-words text-label text-error">
          {state.error}
        </p>
      )}
    </section>
  );
}
