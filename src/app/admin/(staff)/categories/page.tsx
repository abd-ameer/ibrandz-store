import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ForbiddenError, requireRole } from "@/core/auth/require-role";
import { listCategories } from "@/core/catalog/categories";
import { AddCategoryForm } from "./add-category-form";
import { CategoryRowActions } from "./category-row-actions";

// Session-dependent and may redirect, so navigation here is never instant (dev validation off).
export const instant = false;

export const metadata: Metadata = { title: "Categories" };

// Categories (FR-CAT-002, 08 §4). Owner and Store Manager (01 §4).
async function staffMember() {
  await connection(); // per request: reading a session needs the current time
  try {
    return await requireRole("categories.manage");
  } catch (err) {
    if (err instanceof ForbiddenError) redirect("/admin/login");
    throw err;
  }
}

export default async function CategoriesPage() {
  const actor = await staffMember();
  const categories = await listCategories(actor);
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-gutter py-12">
      <div className="flex flex-col gap-2">
        <p className="text-[18px] font-bold uppercase tracking-logo">I-BRANDZ</p>
        <Link href="/admin" className="inline-flex min-h-tap items-center self-start text-body underline">
          Admin home
        </Link>
      </div>
      <h1 className="text-title font-medium">Categories</h1>

      <section className="flex flex-col gap-4" aria-labelledby="category-list">
        <h2 id="category-list" className="text-section font-medium uppercase">
          All categories
        </h2>
        {categories.length === 0 ? (
          <p className="text-body text-grey-text">No categories yet.</p>
        ) : (
          <ul className="flex flex-col border-t border-line">
            {categories.map((c) => (
              <li
                key={c.id}
                className="flex flex-col gap-3 border-b border-line py-4 md:flex-row md:items-start md:justify-between"
                data-testid="category-row"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="break-words text-body font-medium">{c.name}</p>
                  <p className="text-label text-grey-text">
                    Code {c.code} · {c.sizeList} sizes · {c.productCount}{" "}
                    {c.productCount === 1 ? "product" : "products"}
                  </p>
                </div>
                <CategoryRowActions categoryId={c.id} name={c.name} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="add-category">
        <h2 id="add-category" className="text-section font-medium uppercase">
          Add category
        </h2>
        <AddCategoryForm />
      </section>
    </main>
  );
}
