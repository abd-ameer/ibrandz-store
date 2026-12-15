import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getShopProduct } from "@/core/shop/product";
import { ProductView } from "./_components/product-view";

type Props = { params: Promise<{ slug: string }> };

// Product page (FR-CAT-007 to 009, 11 §5.5). Read per request: stock, price and a Hide show at once (never "use cache").
// A Draft or unknown address is answered with a real 404 by src/proxy.ts before it gets here; notFound() below is
// the fallback for a product hidden in between (it shows "Product not found" with status 200).
export default function ProductPage({ params }: Props) {
  return (
    <main>
      <Suspense
        fallback={
          <div className="lg:grid lg:grid-cols-2" aria-busy>
            <div className="aspect-[4/5] w-full bg-surface" />
          </div>
        }
      >
        <Product params={params} />
      </Suspense>
    </main>
  );
}

async function Product({ params }: Props) {
  await connection();
  const product = await getShopProduct((await params).slug);
  if (!product) notFound();
  return <ProductView product={product} />;
}
