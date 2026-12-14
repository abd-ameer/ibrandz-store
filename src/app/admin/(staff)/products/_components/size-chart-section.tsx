import Link from "next/link";
import { useId } from "react";
import { MIN_SIZE_CHART_WIDTH, type ProductSizeChart } from "@/core/catalog/size-charts";
import { ImageUpload } from "@/ui/image-upload";
import { SizeChartImage } from "@/ui/size-chart-image";
import { RemoveImageButton } from "../../../_components/remove-image-button";
import { removeProductSizeChartAction, setProductSizeChartAction } from "../media-actions";

// FR-CAT-009: the product's own chart, shown instead of its category's.
export function SizeChartSection({ productId, chart }: { productId: string; chart: ProductSizeChart }) {
  const id = useId();
  const { categoryName, own, category } = chart;
  const shown = own ?? category;
  return (
    <section className="flex flex-col gap-4" aria-labelledby={id}>
      <h2 id={id} className="text-section font-medium uppercase">
        Size chart
      </h2>
      <p className="break-words text-body">
        {own
          ? "This product has its own chart."
          : category
            ? `This product shows the ${categoryName} chart.`
            : "There is no chart, so the product page has no Size guide link."}
      </p>
      {shown && (
        <div className="max-w-sm">
          <SizeChartImage
            chart={shown}
            alt={own ? "This product's size chart" : `${categoryName} size chart`}
            sizes="(max-width: 420px) 100vw, 384px"
          />
        </div>
      )}
      {own && (
        <RemoveImageButton
          action={removeProductSizeChartAction}
          fields={{ productId }}
          label="Remove this product's size chart"
          title="Remove size chart"
          message="Remove this product's own size chart? This cannot be undone."
        />
      )}
      <p className="text-label text-grey-text">
        JPG, PNG or WEBP, at least {MIN_SIZE_CHART_WIDTH} px wide, up to 5 MB.
      </p>
      <ImageUpload
        label={own ? "Replace this product's chart" : "Add a chart for this product only"}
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
