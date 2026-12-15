import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ForbiddenError, requireRole } from "@/core/auth/require-role";
import { listStaff } from "@/core/auth/staff";
import { AddStaffForm } from "./add-staff-form";
import { StaffRowActions } from "./staff-row-actions";

// Session-dependent and may redirect, so navigation here is never instant (dev validation off).
export const instant = false;

export const metadata: Metadata = { title: "Staff" };

const ROLE_NAMES = { OWNER: "Owner", STORE_MANAGER: "Store Manager" } as const;
const STATUS_NAMES = { INVITED: "Invited", ACTIVE: "Active", DISABLED: "Disabled" } as const;

// Settings → Staff (FR-ADM-002, FR-ADM-003). Owner only (01 §4). A Store Manager opening this address
// is refused by requireRole() (which logs the refusal) and sees no staff data.
async function owner() {
  await connection(); // per request: reading a session needs the current time
  try {
    return await requireRole("staff.manage");
  } catch (err) {
    if (!(err instanceof ForbiddenError)) throw err;
    if (err.reason === "NO_SESSION") redirect("/admin/login");
    return null;
  }
}

export default async function StaffPage() {
  const actor = await owner();
  if (!actor)
    return (
      <Shell>
        <p role="alert" className="text-body" data-testid="access-refused">
          Only the Owner can manage staff.
        </p>
      </Shell>
    );

  const staff = await listStaff(actor);
  return (
    <Shell>
      <section className="flex flex-col gap-4" aria-labelledby="add-staff">
        <h2 id="add-staff" className="text-section font-medium uppercase">
          Add staff member
        </h2>
        <p className="text-body text-grey-text">
          They get an email to set their own password. The role is Store Manager.
        </p>
        <AddStaffForm />
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="staff-list">
        <h2 id="staff-list" className="text-section font-medium uppercase">
          Staff
        </h2>
        <ul className="flex flex-col border-t border-line">
          {staff.map((s) => (
            <li
              key={s.id}
              className="flex flex-col gap-3 border-b border-line py-4 md:flex-row md:items-start md:justify-between"
              data-testid="staff-row"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-body font-medium">{s.name}</p>
                <p className="break-all text-body text-grey-text">{s.email}</p>
                <p className="text-label">
                  {ROLE_NAMES[s.role]} · <span data-testid="staff-status">{STATUS_NAMES[s.status]}</span>
                </p>
              </div>
              <StaffRowActions staffId={s.id} name={s.name} role={s.role} status={s.status} />
            </li>
          ))}
        </ul>
      </section>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-gutter py-12">
      <div className="flex flex-col gap-2">
        <p className="text-[18px] font-bold uppercase tracking-logo">I-BRANDZ</p>
        <Link href="/admin" className="inline-flex min-h-tap items-center self-start text-body underline">
          Admin home
        </Link>
      </div>
      <h1 className="text-title font-medium">Settings · Staff</h1>
      {children}
    </main>
  );
}
