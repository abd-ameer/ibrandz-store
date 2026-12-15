import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ForbiddenError, requireRole } from "@/core/auth/require-role";
import { Button } from "@/ui/button";
import { logOutAction } from "../actions";

// Session-dependent and may redirect, so navigation here is never instant (dev validation off).
export const instant = false;

const ROLE_NAMES = { OWNER: "Owner", STORE_MANAGER: "Store Manager" } as const;

// P1 placeholder for the admin home (replaced in P7, FR-ADM-005/006).
// Any Active staff member may see it (FR-ROL-001). Refused (no, expired or revoked session, disabled
// account) goes to the login page.
async function currentStaff() {
  await connection(); // per request: reading a session needs the current time
  try {
    return await requireRole();
  } catch (err) {
    if (err instanceof ForbiddenError) redirect("/admin/login");
    throw err;
  }
}

export default async function AdminHomePage() {
  const staff = await currentStaff();
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-gutter py-12">
      <p className="text-[18px] font-bold uppercase tracking-logo">I-BRANDZ</p>
      <h1 className="text-title font-medium">Admin</h1>
      <p className="text-body" data-testid="staff-identity">
        Logged in as {staff.name} ({ROLE_NAMES[staff.role]})
      </p>
      {staff.role === "OWNER" && (
        // FR-ADM-002: a plain link until the admin home layout (P7). The Staff page checks the role itself.
        <Link
          href="/admin/settings/staff"
          className="inline-flex min-h-tap items-center self-start text-body underline"
        >
          Settings · Staff
        </Link>
      )}
      <form action={logOutAction}>
        <Button type="submit" variant="secondary">
          Log out
        </Button>
      </form>
    </main>
  );
}
