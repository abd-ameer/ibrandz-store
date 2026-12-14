import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentStaff } from "@/core/auth/current";
import { LoginForm } from "./login-form";

// Session-dependent and may redirect, so navigation here is never instant (dev validation off).
export const instant = false;

export const metadata: Metadata = { title: "Log in" };

// FR-ADM-001: staff log in at /admin/login. Already signed in: go to the admin home.
export default async function AdminLoginPage() {
  if (await getCurrentStaff()) redirect("/admin");
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-8 px-gutter py-16">
      <p className="text-[18px] font-bold uppercase tracking-logo">I-BRANDZ</p>
      <h1 className="text-title font-medium">Staff log in</h1>
      <LoginForm />
    </main>
  );
}
