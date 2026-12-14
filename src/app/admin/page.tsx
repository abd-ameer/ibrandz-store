import { redirect } from "next/navigation";
import { getCurrentStaff } from "@/core/auth/current";
import { Button } from "@/ui/button";
import { logOutAction } from "./actions";

// Session-dependent and may redirect, so navigation here is never instant (dev validation off).
export const instant = false;

const ROLE_NAMES = { OWNER: "Owner", STORE_MANAGER: "Store Manager" } as const;

// P1 placeholder for the admin home (replaced in P7, FR-ADM-005/006).
// The redirect is for convenience only; the real check is requireRole() in every action (FR-ROL-001).
export default async function AdminHomePage() {
  const staff = await getCurrentStaff();
  if (!staff) redirect("/admin/login");
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-gutter py-12">
      <p className="text-[18px] font-bold uppercase tracking-logo">I-BRANDZ</p>
      <h1 className="text-title font-medium">Admin</h1>
      <p className="text-body" data-testid="staff-identity">
        Logged in as {staff.name} ({ROLE_NAMES[staff.role]})
      </p>
      <form action={logOutAction}>
        <Button type="submit" variant="secondary">
          Log out
        </Button>
      </form>
    </main>
  );
}
