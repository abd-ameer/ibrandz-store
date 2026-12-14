import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProduct, getProductFormChoices } from "@/core/catalog/products";
import { PageHeader } from "../_components/page-header";
import { ProductForm } from "../_components/product-form";
import { staffMember } from "../_components/staff-member";
import { VariantsSection } from "../_components/variants-section";

export const instant = false;

export const metadata: Metadata = { title: "Edit product" };

// Edit a product: one component per section (p2-04 and p2-05 add their own). No Delete (CR-016).
export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await staffMember();
  const { id } = await params;
  const [product, choices] = await Promise.all([getProduct(actor, id), getProductFormChoices(actor)]);
  if (!product) notFound();
  const { name, categoryId, fitId, price, description, sizes, colours, status, variants } = product;
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-gutter py-12">
      <PageHeader title={name} back="/admin/products" backLabel="All products" />
      <p className="text-body text-grey-text">{status === "PUBLISHED" ? "Published" : "Draft"}</p>
      <ProductForm
        key={product.id}
        productId={product.id}
        initial={{ name, categoryId, fitId, price: String(price), description, sizes, colours }}
        choices={choices}
      />
      <VariantsSection variants={variants} />
    </main>
  );
}
