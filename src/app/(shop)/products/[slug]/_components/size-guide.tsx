"use client";

import { X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { SizeChartImage } from "@/ui/size-chart-image";

// FR-CAT-009, 11 §5.11: "Size guide" opens the chart in the right drawer on a laptop, full screen on a phone
// (the same modal <dialog> as the Filter & Sort drawer). Tap the chart to zoom. The chart's saved width and height
// reserve its space, so it does not jump while loading (NFR-PERF-003).

type Chart = { url: string; width: number; height: number };

export function SizeGuide({ chart, productName }: { chart: Chart; productName: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [zoomed, setZoomed] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setZoomed(false);
          dialog.current?.showModal();
        }}
        className="flex min-h-tap cursor-pointer items-center text-ui text-grey-text underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-black"
      >
        Size guide
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={title}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="fixed inset-y-0 my-0 mr-0 ml-auto h-dvh max-h-none w-(--drawer-w) max-w-none translate-x-full overflow-hidden bg-white p-0 text-black backdrop:bg-(--overlay) transition-[translate,display,overlay] transition-discrete duration-(--dur-drawer) ease-drawer open:translate-x-0 starting:open:translate-x-full"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-gutter">
            <h2 id={title} className="py-3 text-section font-medium uppercase">
              Size guide
            </h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="-mr-3 flex size-tap cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-black"
            >
              <X size={20} strokeWidth={1.25} aria-hidden />
            </button>
          </div>
          <div className="flex-1 overflow-auto">
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              aria-label={zoomed ? "Zoom out" : "Zoom in"}
              className={`block ${zoomed ? "w-[200%] cursor-zoom-out" : "w-full cursor-zoom-in"}`}
            >
              {/* Phones show it full screen (750 or 1080 px copy), the laptop drawer is 510 px (a 1020 px copy). */}
              <SizeChartImage
                chart={chart}
                alt={`Size guide for ${productName}`}
                sizes={zoomed ? "200vw" : "(min-width: 1024px) 510px, 100vw"}
              />
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
