"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/ui/button";
import { TextField } from "@/ui/text-field";

// FR-ADM-001/002: the new person sets their own password from an emailed link (invite or reset).
// Messages appear in place (11 §6.11): a password problem under the field, a used or expired link
// in place of the form.
export type SetPasswordState = { error?: string; linkProblem?: string };

export function SetPasswordForm({
  action,
  token,
  submitLabel,
}: {
  action: (prev: SetPasswordState, formData: FormData) => Promise<SetPasswordState>;
  token: string;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  if (state.linkProblem) return <LinkProblem message={state.linkProblem} />;
  return (
    <form action={formAction} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="token" value={token} />
      <TextField
        id="password"
        name="password"
        type="password"
        label="New password"
        autoComplete="new-password"
        minLength={10}
        required
        error={state.error}
        aria-describedby={state.error ? "password-error" : "password-hint"}
      />
      {!state.error && (
        <p id="password-hint" className="-mt-4 text-label text-grey-text">
          At least 10 characters.
        </p>
      )}
      <Button type="submit" fullWidth disabled={pending}>
        {pending ? "Saving..." : submitLabel}
      </Button>
    </form>
  );
}

/** A used or expired link: the message, and the way back to the login page. */
export function LinkProblem({ message }: { message: string }) {
  return (
    <div className="flex flex-col gap-4">
      <p role="alert" className="text-body" data-testid="link-problem">
        {message}
      </p>
      <Link href="/admin/login" className="inline-flex min-h-tap items-center text-body underline">
        Go to log in
      </Link>
    </div>
  );
}
