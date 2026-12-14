"use server";

import { redirect } from "next/navigation";
import { setSessionCookie } from "@/core/auth/current";
import { logIn, loginErrorMessage } from "@/core/auth/login";

// FR-ADM-001. Thin: the rules (lockout, Active only, sessions) live in src/core/auth.
export type LoginFormState = { error?: string; email?: string };

export async function logInAction(_prev: LoginFormState, formData: FormData): Promise<LoginFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password.", email };

  const result = await logIn({ email, password });
  if (!result.ok) return { error: loginErrorMessage(result), email };

  await setSessionCookie(result.token);
  redirect("/admin");
}
