import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { coloursWithoutPhotos, listProductPhotos } from "@/core/catalog/photos";
import { getProduct, getProductFormChoices } from "@/core/catalog/products";
import { getProductSizeChart } from "@/core/catalog/size-charts";
import { NoPhotoNotes } from "../_components/no-photo-notes";
import { PageHeader } from "../_components/page-header";
import { PhotosSection } from "../_components/photos-section";
import { ProductForm } from "../_components/product-form";
import { SizeChartSection } from "../_components/size-chart-section";
import { staffMember } from "../_components/staff-member";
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
      <div className="flex flex-col gap-1">
        <p className="text-body text-grey-text">{status === "PUBLISHED" ? "Published" : "Draft"}</p>
        <NoPhotoNotes colours={coloursWithoutPhotos(colours, photos).map((c) => c.name)} />
      </div>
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
    </main>
  );
}
