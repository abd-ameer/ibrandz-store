import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { roleAllows } from "@/core/auth/permissions";
import { coloursWithoutPhotos, listProductPhotos } from "@/core/catalog/photos";
import { getProduct, getProductFormChoices } from "@/core/catalog/products";
import { getProductSizeChart } from "@/core/catalog/size-charts";
import { NoPhotoNotes } from "../_components/no-photo-notes";
import { PageHeader } from "../_components/page-header";
import { PhotosSection } from "../_components/photos-section";
import { ProductForm } from "../_components/product-form";
import { SizeChartSection } from "../_components/size-chart-section";
import { staffMember } from "../_components/staff-member";
import { StatusSection } from "../_components/status-section";
import { VariantsSection } from "../_components/variants-section";

export const instant = false;

export const metadata: Metadata = { title: "Edit product" };

// Edit a product: one component per section (p2-04 and p2-05 add their own). No Delete (CR-016).
export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await staffMember();
  const { id } = await params;
  const [product, choices, photos, sizeChart] = await Promise.all([
    getProduct(actor, id),
    getProductFormChoices(actor),
    listProductPhotos(actor, id),
    getProductSizeChart(actor, id),
  ]);
  if (!product || !sizeChart) notFound();
  const { name, categoryId, fitId, price, description, sizes, colours, status, variants } = product;
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-gutter py-12">
      <PageHeader title={name} back="/admin/products" backLabel="All products" />
      <StatusSection productId={product.id} published={status === "PUBLISHED"}>
        <NoPhotoNotes colours={coloursWithoutPhotos(colours, photos).map((c) => c.name)} />
      </StatusSection>
      <ProductForm
        key={product.id}
        productId={product.id}
        initial={{ name, categoryId, fitId, price: String(price), description, sizes, colours }}
        choices={choices}
      />
      <PhotosSection
        productId={product.id}
        published={status === "PUBLISHED"}
        colours={colours}
        photos={photos}
      />
      <SizeChartSection productId={product.id} chart={sizeChart} />
      <VariantsSection variants={variants} />
      {/* FR-INV-006: the product's stock page. Hiding the link is not the check: the page calls requireRole(). */}
      {roleAllows(actor.role, "stock.adjust") && (
        <Link
          href={`/admin/products/${encodeURIComponent(product.id)}/stock`}
          className="inline-flex min-h-tap items-center self-start text-body underline"
        >
          Stock
        </Link>
      )}
      {/* FR-ADM-010: Owner only. Hiding the link is not the check: the page calls requireRole() itself. */}
      {roleAllows(actor.role, "prices.history") && (
        <Link
          href={`/admin/price-changes?product=${encodeURIComponent(product.id)}`}
          className="inline-flex min-h-tap items-center self-start text-body underline"
        >
          Price changes for this product
        </Link>
      )}
    </main>
  );
}
