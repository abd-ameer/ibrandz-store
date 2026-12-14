import type { Metadata } from "next";
import { getProductFormChoices } from "@/core/catalog/products";
import { PageHeader } from "../_components/page-header";
import { ProductForm, type ProductFormValues } from "../_components/product-form";
import { staffMember } from "../_components/staff-member";

export const instant = false;

export const metadata: Metadata = { title: "Add product" };

const EMPTY: ProductFormValues = {
  name: "",
  categoryId: "",
  fitId: "",
  price: "",
  description: "",
  sizes: [],
  colours: [{ name: "", swatchHex: null }],
};

// FR-CAT-004, FR-CAT-011: a new product is saved as Draft.
export default async function NewProductPage() {
  const choices = await getProductFormChoices(await staffMember());
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-gutter py-12">
      <PageHeader title="Add product" back="/admin/products" backLabel="All products" />
      <ProductForm productId={null} initial={EMPTY} choices={choices} />
    </main>
  );
}
