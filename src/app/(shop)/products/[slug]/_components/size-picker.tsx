import { Mail } from "lucide-react";
import type { Ref } from "react";
import type { ShopColour, ShopSize } from "@/core/shop/product";

// 11 §6.6: size buttons for the chosen colour (FR-CAT-007). Only the sizes switched on for that colour are shown.
// Sold out: text at 54% black, a thin diagonal line and a tiny mail icon; still tappable, because choosing it shows
// the back-in-stock alert instead of Add to cart. Chosen: bold text and a 1 px black line along the bottom.

// The diagonal line of a sold-out size, drawn over the grey box.
const DIAGONAL =
  "linear-gradient(to top right, transparent calc(50% - 0.5px), var(--color-muted) calc(50% - 0.5px), var(--color-muted) calc(50% + 0.5px), transparent calc(50% + 0.5px))";

export function SizePicker({
  colour,
  chosen,
  onChoose,
  prompt,
  sizeGuide,
  ref,
}: {
  colour: ShopColour;
  chosen: ShopSize | null;
  onChoose: (label: string) => void;
  /** "Choose a size" above the row after Add to cart was tapped with no size (DES-050). */
  prompt: boolean;
  /** The "Size guide" link, or null when there is no chart (FR-CAT-009). */
  sizeGuide: React.ReactNode;
  ref: Ref<HTMLDivElement>;
}) {
  // Tops XS to 4XL: 8 in a row on a laptop. Waist sizes (up to 11): 6 a row. Phone: 4 a row.
  const columns = colour.sizes.length <= 8 ? "lg:grid-cols-8" : "lg:grid-cols-6";
  return (
    <div ref={ref} role="group" aria-labelledby="size-label" className="flex scroll-mt-40 flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <p id="size-label" className="text-label">
          <span className="font-bold">Size</span> <span className="text-grey-text">{chosen?.label}</span>{" "}
          {chosen && (
            <span data-testid="stock-note" className={chosen.soldOut ? "text-grey-text" : "text-success"}>
              {chosen.soldOut ? "Sold out" : "In stock"}
            </span>
          )}
        </p>
        {sizeGuide}
      </div>
      {prompt && !chosen && (
        <p role="alert" className="text-ui text-error">
          Choose a size
        </p>
      )}
      <div className={`grid grid-cols-4 gap-(--size-gap) ${columns}`}>
        {colour.sizes.map((size) => {
          const isChosen = chosen?.label === size.label;
          return (
            <button
              key={size.label}
              type="button"
              aria-pressed={isChosen}
              onClick={() => onChoose(size.label)}
              style={size.soldOut ? { backgroundImage: DIAGONAL } : undefined}
              className={`relative h-tap cursor-pointer rounded-sm bg-surface text-ui focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                size.soldOut ? "text-muted" : ""
              } ${isChosen ? "font-bold shadow-[inset_0_-1px_0_var(--color-black)]" : ""}`}
            >
              {size.label}
              {size.soldOut && (
                <>
                  <Mail size={10} strokeWidth={1.5} aria-hidden className="absolute right-1 bottom-1" />
                  <span className="sr-only"> sold out</span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
