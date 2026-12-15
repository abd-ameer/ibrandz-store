import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentStaff } from "@/core/auth/current";
import { LoginForm } from "./login-form";

// Session-dependent and may redirect, so navigation here is never instant (dev validation off).
export const instant = false;

export const metadata: Metadata = { title: "Log in" };

// FR-ADM-001: staff log in at /admin/login. Already signed in: go to the admin home.
// `?password=set` comes from the invite and reset pages (FR-ADM-002).
export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ password?: string | string[] }>;
}) {
  await connection(); // per request: reading a session needs the current time
  if (await getCurrentStaff()) redirect("/admin");
  const passwordSet = (await searchParams).password === "set";
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-8 px-gutter py-16">
      <p className="text-[18px] font-bold uppercase tracking-logo">I-BRANDZ</p>
      <h1 className="text-title font-medium">Staff log in</h1>
      {passwordSet && (
        <p role="status" className="text-body" data-testid="password-set">
          Your password is set. Log in with it.
        </p>
      )}
      <LoginForm />
      <Link
        href="/admin/forgot-password"
        className="-mt-4 inline-flex min-h-tap items-center self-start text-body underline"
      >
        Forgot password?
      </Link>
    </main>
  );
}
