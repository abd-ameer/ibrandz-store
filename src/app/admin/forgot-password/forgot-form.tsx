"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/ui/button";
import { TextField } from "@/ui/text-field";
import { forgotPasswordAction, type ForgotState } from "./actions";

export function ForgotForm() {
  const [state, action, pending] = useActionState<ForgotState, FormData>(forgotPasswordAction, {});
  if (state.sent)
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="text-body" data-testid="reset-requested">
          If this email belongs to a staff account, we have sent a link to reset the password. The link works
          once and expires in 1 hour.
        </p>
        <Link href="/admin/login" className="inline-flex min-h-tap items-center text-body underline">
          Back to log in
        </Link>
      </div>
    );
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <TextField
        id="email"
        name="email"
        type="email"
        label="Email"
        autoComplete="username"
        inputMode="email"
        required
        error={state.error}
      />
      <Button type="submit" fullWidth disabled={pending}>
        {pending ? "Sending..." : "Send reset link"}
      </Button>
      <Link href="/admin/login" className="inline-flex min-h-tap items-center self-start text-body underline">
        Back to log in
      </Link>
    </form>
  );
}
