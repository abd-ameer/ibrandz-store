import Image from "next/image";

// FR-CAT-009: only the chart's key is saved, so it sits in a box of a fixed shape (no jump while loading).
export function SizeChartImage({ url, alt }: { url: string; alt: string }) {
  return (
    <div className="relative aspect-[4/3] w-full max-w-sm bg-surface">
      <Image src={url} alt={alt} fill sizes="(max-width: 420px) 100vw, 384px" className="object-contain" />
    </div>
  );
}
