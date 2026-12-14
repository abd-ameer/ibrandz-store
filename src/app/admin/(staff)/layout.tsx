import { connection } from "next/server";
import { getCurrentStaff } from "@/core/auth/current";
import { roleAllows } from "@/core/auth/permissions";
import { AdminNav } from "@/ui/admin-nav";

// Staff pages (not login, invite, reset or forgot-password): adds the catalog nav.
// This is not the permission check: every page and action calls requireRole() itself (FR-ROL-001).
export const instant = false;

export default async function StaffLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection(); // per request: reading a session needs the current time
  const staff = await getCurrentStaff();
  return (
    <>
      {staff && <AdminNav showPriceChanges={roleAllows(staff.role, "prices.history")} />}
      {children}
    </>
  );
}
