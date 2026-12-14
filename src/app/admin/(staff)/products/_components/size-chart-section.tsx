import Link from "next/link";
import { useId } from "react";
import type { ProductSizeChart } from "@/core/catalog/size-charts";
import { ImageUpload } from "@/ui/image-upload";
import { RemoveImageButton } from "../../../_components/remove-image-button";
import { SizeChartImage } from "../../../_components/size-chart-image";
import { removeProductSizeChartAction, setProductSizeChartAction } from "../media-actions";

// FR-CAT-009: the product's own chart, shown instead of its category's.
export function SizeChartSection({ productId, chart }: { productId: string; chart: ProductSizeChart }) {
  const id = useId();
  const { categoryName, ownUrl, categoryUrl } = chart;
  return (
    <section className="flex flex-col gap-4" aria-labelledby={id}>
      <h2 id={id} className="text-section font-medium uppercase">
        Size chart
      </h2>
      <p className="break-words text-body">
        {ownUrl
          ? "This product has its own chart."
          : categoryUrl
            ? `This product shows the ${categoryName} chart.`
            : "There is no chart, so the product page has no Size guide link."}
      </p>
      {ownUrl ? (
        <SizeChartImage url={ownUrl} alt="This product's size chart" />
      ) : (
        categoryUrl && <SizeChartImage url={categoryUrl} alt={`${categoryName} size chart`} />
      )}
      {ownUrl && (
        <RemoveImageButton
          action={removeProductSizeChartAction}
          fields={{ productId }}
          label="Remove this product's size chart"
          title="Remove size chart"
          message="Remove this product's own size chart? This cannot be undone."
        />
      )}
      <ImageUpload
        label={ownUrl ? "Replace this product's chart" : "Add a chart for this product only"}
        submitLabel="Upload chart"
        action={setProductSizeChartAction}
      >
        <input type="hidden" name="productId" value={productId} />
      </ImageUpload>
      <Link
        href="/admin/size-charts"
        className="inline-flex min-h-tap items-center self-start text-body underline"
      >
        Category size charts
      </Link>
    </section>
  );
}
