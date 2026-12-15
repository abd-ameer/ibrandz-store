import Image from "next/image";
import type { ShopColour } from "@/core/shop/product";
import { NoPhotoBox } from "@/ui/no-photo-box";

// 11 §6.5: the first photo of each colour (65 x 82 px), the chosen one underlined 1 px black. A colour with every
// size sold out is shown at 50% with "Sold out" below, but can still be chosen (back-in-stock alert, FR-MKT-001).
// Black on white only: the chosen state is never champagne (DEC-157).

export function ColourPicker({
  colours,
  chosen,
  onChoose,
}: {
  colours: ShopColour[];
  chosen: ShopColour;
  onChoose: (id: string) => void;
}) {
  return (
    <div role="group" aria-labelledby="colour-label" className="flex flex-col gap-2">
      <p id="colour-label" className="text-label">
        <span className="font-bold">Colour</span> <span className="text-grey-text">{chosen.name}</span>
      </p>
      <div className="flex flex-wrap gap-1">
        {colours.map((colour) => {
          const photo = colour.photos[0];
          const isChosen = colour.id === chosen.id;
          return (
            <button
              key={colour.id}
              type="button"
              aria-pressed={isChosen}
              onClick={() => onChoose(colour.id)}
              className="flex min-h-tap w-[65px] cursor-pointer flex-col items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            >
              <span className={`relative block w-full ${colour.soldOut ? "opacity-50" : ""}`}>
                {photo ? (
                  <span className="relative block aspect-[4/5] w-full overflow-hidden rounded-sm bg-surface">
                    <Image src={photo.url} alt="" fill sizes="65px" loading="lazy" className="object-cover" />
                  </span>
                ) : (
                  <NoPhotoBox className="rounded-sm" />
                )}
              </span>
              <span aria-hidden className={`h-px w-full ${isChosen ? "bg-black" : "bg-transparent"}`} />
              <span className="sr-only">{`${colour.name}${colour.soldOut ? ", sold out" : ""}`}</span>
              {colour.soldOut && (
                <span aria-hidden className="text-micro text-grey-text">
                  Sold out
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
