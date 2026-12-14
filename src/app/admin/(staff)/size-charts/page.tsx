import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ForbiddenError, requireRole } from "@/core/auth/require-role";
import { listCategorySizeCharts, MIN_SIZE_CHART_WIDTH } from "@/core/catalog/size-charts";
import { ImageUpload } from "@/ui/image-upload";
import { SizeChartImage } from "@/ui/size-chart-image";
import { RemoveImageButton } from "../../_components/remove-image-button";
import { removeCategorySizeChartAction, setCategorySizeChartAction } from "./actions";

// Session-dependent and may redirect, so navigation here is never instant (dev validation off).
export const instant = false;

export const metadata: Metadata = { title: "Size charts" };

// Size chart per category (FR-CAT-009, 08 §4). Owner and Store Manager (01 §4).
async function staffMember() {
  await connection(); // per request: reading a session needs the current time
  try {
    return await requireRole("categories.manage");
  } catch (err) {
    if (err instanceof ForbiddenError) redirect("/admin/login");
    throw err;
  }
}

export default async function SizeChartsPage() {
  const actor = await staffMember();
  const categories = await listCategorySizeCharts(actor);
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-gutter py-12">
      <div className="flex flex-col gap-2">
        <p className="text-[18px] font-bold uppercase tracking-logo">I-BRANDZ</p>
        <Link href="/admin" className="inline-flex min-h-tap items-center self-start text-body underline">
          Admin home
        </Link>
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="text-title font-medium">Size charts</h1>
        <p className="text-body text-grey-text">
          One chart per category: a JPG, PNG or WEBP image at least {MIN_SIZE_CHART_WIDTH} px wide, up to 5
          MB. A product can have its own chart on its edit page.
        </p>
      </div>
      {categories.length === 0 ? (
        <p className="text-body text-grey-text">No categories yet.</p>
      ) : (
        <ul className="flex flex-col border-t border-line">
          {categories.map((c) => (
            <li key={c.id} className="flex flex-col gap-4 border-b border-line py-6" data-testid="chart-row">
              <h2 className="break-words text-section font-medium uppercase">{c.name}</h2>
              {c.chart ? (
                <>
                  <div className="max-w-sm">
                    <SizeChartImage
                      chart={c.chart}
                      alt={`${c.name} size chart`}
                      sizes="(max-width: 420px) 100vw, 384px"
                    />
                  </div>
                  <RemoveImageButton
                    action={removeCategorySizeChartAction}
                    fields={{ categoryId: c.id }}
                    label={`Remove the ${c.name} size chart`}
                    title="Remove size chart"
                    message={`Remove the ${c.name} size chart? This cannot be undone.`}
                  />
                </>
              ) : (
                <p className="text-body text-grey-text">No chart yet.</p>
              )}
              <ImageUpload
                label={c.chart ? `Replace the ${c.name} chart` : `Add a ${c.name} chart`}
                submitLabel="Upload chart"
                action={setCategorySizeChartAction}
              >
                <input type="hidden" name="categoryId" value={c.id} />
              </ImageUpload>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
