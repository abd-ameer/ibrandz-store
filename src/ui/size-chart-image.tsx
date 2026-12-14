import Image from "next/image";

// FR-CAT-009 (DEC-182): the saved width and height reserve the chart's space while it loads (NFR-PERF-003).
export function SizeChartImage({
  chart,
  alt,
  sizes,
}: {
  chart: { url: string; width: number; height: number };
  alt: string;
  sizes: string; // how wide it is shown, so the browser asks for a copy that fits
}) {
  return (
    <Image
      src={chart.url}
      alt={alt}
      width={chart.width}
      height={chart.height}
      sizes={sizes}
      className="h-auto w-full bg-surface"
    />
  );
}
