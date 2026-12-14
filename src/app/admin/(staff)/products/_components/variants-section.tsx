import { useId } from "react";
import type { ProductDetail } from "@/core/catalog/products";
import { VariantToggle } from "./variant-toggle";

// FR-CAT-006, FR-CAT-012: every size and colour combination with its SKU, switched on or off one by one.
export function VariantsSection({ variants }: { variants: ProductDetail["variants"] }) {
  const id = useId(); // unique: a hidden page may hold another product (cacheComponents)
  return (
    <section className="flex flex-col gap-4" aria-labelledby={id}>
      <h2 id={id} className="text-section font-medium uppercase">
        Variants and SKUs
      </h2>
      <p className="text-label text-grey-text">
        SKUs are fixed after the first publish. A switched-off combination does not appear on the website.
      </p>
      <ul className="flex flex-col border-t border-line">
        {variants.map((v) => (
          <li
            key={v.id}
            className="flex items-center justify-between gap-4 border-b border-line py-3"
            data-testid="variant-row"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <p className="break-words text-body font-medium">{v.label}</p>
              <p className="break-all text-label text-grey-text">
                {v.sku} · {v.enabled ? "On" : "Off"}
              </p>
            </div>
            <VariantToggle variantId={v.id} label={v.label} enabled={v.enabled} />
          </li>
        ))}
      </ul>
    </section>
  );
}
