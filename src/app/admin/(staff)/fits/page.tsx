import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ForbiddenError, requireRole } from "@/core/auth/require-role";
import { listFits } from "@/core/catalog/fits";
import { AddFitForm } from "./add-fit-form";
import { FitRowActions } from "./fit-row-actions";

// Session-dependent and may redirect, so navigation here is never instant (dev validation off).
export const instant = false;

export const metadata: Metadata = { title: "Fits" };

// Fits (FR-CAT-010, 08 §4). Owner and Store Manager (01 §4).
async function staffMember() {
  await connection(); // per request: reading a session needs the current time
  try {
    return await requireRole("fits.add");
  } catch (err) {
    if (err instanceof ForbiddenError) redirect("/admin/login");
    throw err;
  }
}

export default async function FitsPage() {
  const actor = await staffMember();
  const fits = await listFits(actor);
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-gutter py-12">
      <div className="flex flex-col gap-2">
        <p className="text-[18px] font-bold uppercase tracking-logo">I-BRANDZ</p>
        <Link href="/admin" className="inline-flex min-h-tap items-center self-start text-body underline">
          Admin home
        </Link>
      </div>
      <h1 className="text-title font-medium">Fits</h1>

      <section className="flex flex-col gap-4" aria-labelledby="fit-list">
        <h2 id="fit-list" className="text-section font-medium uppercase">
          All fits
        </h2>
        {fits.length === 0 ? (
          <p className="text-body text-grey-text">No fits yet.</p>
        ) : (
          <ul className="flex flex-col border-t border-line">
            {fits.map((f) => (
              <li
                key={f.id}
                className="flex flex-col gap-3 border-b border-line py-4 md:flex-row md:items-start md:justify-between"
                data-testid="fit-row"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="break-words text-body font-medium">{f.name}</p>
                  <p className="text-label text-grey-text">
                    {f.productCount} {f.productCount === 1 ? "product" : "products"}
                  </p>
                </div>
                <FitRowActions fitId={f.id} name={f.name} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="add-fit">
        <h2 id="add-fit" className="text-section font-medium uppercase">
          Add fit
        </h2>
        <AddFitForm />
      </section>
    </main>
  );
}
