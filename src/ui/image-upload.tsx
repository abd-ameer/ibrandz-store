"use client";

import { useActionState, useEffect, useId, useState, type ReactNode } from "react";
import { MAX_UPLOAD_BYTES, PHOTO_TYPES } from "@/core/storage/limits";
import { Button } from "./button";

// Choose an image, see it, upload it (FR-CAT-008, FR-CAT-009). One file at a time. The type and size checks
// here save a pointless upload; the storage adapter checks again on the server.

export type UploadState = { error?: string };

export type ImageUploadProps = {
  label: string;
  submitLabel: string;
  action: (prev: UploadState, formData: FormData) => Promise<UploadState>; // the file arrives as "photo"
  children?: ReactNode; // hidden inputs sent with the file
};

function checkFile(file: File): string | undefined {
  if (!(file.type in PHOTO_TYPES)) return "Please choose a JPG, PNG or WEBP photo.";
  if (file.size > MAX_UPLOAD_BYTES) return "This photo is bigger than 5 MB. Please choose a smaller one.";
}

export function ImageUpload({ label, submitLabel, action, children }: ImageUploadProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const [preview, setPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string>();
  const [state, formAction, pending] = useActionState<UploadState, FormData>(async (prev, formData) => {
    const result = await action(prev, formData);
    setPreview(null); // React empties the file input after an action
    return result;
  }, {});
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const error = fileError ?? (preview ? undefined : state.error);

  return (
    <form action={formAction} className="flex w-full flex-col gap-3">
      {children}
      <label htmlFor={id} className="text-label font-medium">
        {label}
      </label>
      <input
        id={id}
        type="file"
        name="photo"
        accept={Object.keys(PHOTO_TYPES).join(",")}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={
          "min-h-tap w-full text-input file:mr-3 file:h-11 file:border file:border-solid file:border-black " +
          "file:bg-white file:px-4 file:text-ui file:font-medium file:uppercase"
        }
        onChange={(e) => {
          const file = e.target.files?.[0];
          const problem = file && checkFile(file);
          setFileError(problem);
          if (problem) e.target.value = "";
          setPreview(file && !problem ? URL.createObjectURL(file) : null);
        }}
      />
      {preview && (
        // A file on this device: next/image and its storage loader cannot show it.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Chosen photo" className="max-h-48 w-auto self-start object-contain" />
      )}
      {error && (
        <p id={errorId} role="alert" className="text-label text-error">
          {error}
        </p>
      )}
      <Button type="submit" className="h-btn-sm self-start px-4" disabled={!preview || pending}>
        {pending ? "Uploading…" : submitLabel}
      </Button>
    </form>
  );
}
