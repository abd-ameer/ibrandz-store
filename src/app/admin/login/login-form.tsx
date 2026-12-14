"use client";

import { useActionState } from "react";
import { Button } from "@/ui/button";
import { TextField } from "@/ui/text-field";
import { logInAction, type LoginFormState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginFormState, FormData>(logInAction, {});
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
        defaultValue={state.email}
        key={state.email ?? ""}
      />
      <TextField
        id="password"
        name="password"
        type="password"
        label="Password"
        autoComplete="current-password"
        required
      />
      {state.error && (
        <p role="alert" className="text-label text-error">
          {state.error}
        </p>
      )}
      <Button type="submit" fullWidth disabled={pending} data-testid="primary-button">
        {pending ? "Logging in..." : "Log in"}
      </Button>
    </form>
  );
}
