"use client";

import { useActionState, useRef, useState } from "react";
import { Button } from "@/ui/button";
import { ConfirmDialog } from "@/ui/confirm-dialog";
import { TextField } from "@/ui/text-field";
import { deleteFitAction, renameFitAction, type RowState } from "./actions";

const SMALL = "h-btn-sm px-4";

// FR-CAT-010: Rename (opens a field) and Delete (asks first). The server refuses a fit in use.
export function FitRowActions({ fitId, name }: { fitId: string; name: string }) {
  const [editing, setEditing] = useState(false);
  const [renamed, rename, renaming] = useActionState<RowState, FormData>(async (prev, formData) => {
    const result = await renameFitAction(prev, formData);
    if (!result.error) setEditing(false);
    return result;
  }, {});
  const [deleted, remove, deleting] = useActionState<RowState, FormData>(deleteFitAction, {});
  const confirmDelete = useRef<HTMLDialogElement>(null);

  if (editing)
    return (
      <form action={rename} className="flex w-full flex-col gap-3 md:max-w-xs" noValidate>
        <input type="hidden" name="fitId" value={fitId} />
        <TextField
          id={`rename-${fitId}`}
          name="name"
          label="New name"
          autoComplete="off"
          maxLength={30}
          defaultValue={name}
          error={renamed.error}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={renaming} className={SMALL}>
            Save
          </Button>
          <Button variant="secondary" className={SMALL} onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </div>
      </form>
    );

  return (
    <div className="flex flex-col gap-2 md:max-w-xs">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          className={SMALL}
          aria-label={`Rename: ${name}`}
          onClick={() => setEditing(true)}
        >
          Rename
        </Button>
        <Button
          variant="secondary"
          className={SMALL}
          disabled={deleting}
          aria-label={`Delete: ${name}`}
          onClick={() => confirmDelete.current?.showModal()}
        >
          Delete
        </Button>
      </div>
      <ConfirmDialog
        ref={confirmDelete}
        title="Delete fit"
        message={`Delete "${name}"? This cannot be undone.`}
        confirmLabel="Delete"
        action={remove}
      >
        <input type="hidden" name="fitId" value={fitId} />
      </ConfirmDialog>
      {renamed.message && (
        <p role="status" className="text-label text-success">
          {renamed.message}
        </p>
      )}
      {deleted.error && (
        <p role="alert" className="text-label text-error">
          {deleted.error}
        </p>
      )}
    </div>
  );
}
