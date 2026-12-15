"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import type { ShopPhoto } from "@/core/shop/product";
import { NoPhotoBox } from "@/ui/no-photo-box";

// DES-050: the photos of the chosen colour only (FR-CAT-008), one at a time. Phone: swipe. Laptop: arrows and
// the keyboard's left and right keys. "1 / 5" counter bottom left. No photo: the plain box (DEC-181).
// NFR-PERF-003: the first photo loads at once, the rest as they come near; every slide reserves a 4:5 space.
// The page gives this a `key` per colour, so a new colour starts at its first photo.

const SIZES = "(min-width: 1024px) 50vw, 100vw";

const arrow =
  "absolute top-1/2 hidden size-tap -translate-y-1/2 cursor-pointer items-center justify-center bg-white/80 text-black focus-visible:outline-2 focus-visible:outline-black lg:flex";

export function Gallery({ photos, name }: { photos: ShopPhoto[]; name: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  function go(to: number) {
    const el = track.current;
    if (!el) return;
    const next = Math.min(Math.max(to, 0), photos.length - 1);
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "ArrowLeft") go(index - 1);
    else if (e.key === "ArrowRight") go(index + 1);
    else return;
    e.preventDefault();
  }

  if (photos.length === 0) return <NoPhotoBox />;

  return (
    <div className="relative">
      <div
        ref={track}
        role="region"
        aria-roledescription="carousel"
        aria-label={`Photos of ${name}`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((photo, i) => (
          <div
            key={photo.url}
            data-testid="gallery-photo"
            className="relative aspect-[4/5] w-full shrink-0 snap-center bg-surface"
          >
            <Image
              src={photo.url}
              alt={`${name}, photo ${i + 1} of ${photos.length}`}
              fill
              sizes={SIZES}
              loading={i === 0 ? "eager" : "lazy"}
              className="object-cover"
            />
          </div>
        ))}
      </div>
      {photos.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(index - 1)}
            disabled={index === 0}
            aria-label="Previous photo"
            className={`${arrow} left-3 disabled:hidden`}
          >
            <ChevronLeft size={20} strokeWidth={1.25} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            disabled={index === photos.length - 1}
            aria-label="Next photo"
            className={`${arrow} right-3 disabled:hidden`}
          >
            <ChevronRight size={20} strokeWidth={1.25} aria-hidden />
          </button>
        </>
      )}
      <p
        aria-live="polite"
        data-testid="gallery-counter"
        className="absolute bottom-3 left-3 bg-white/80 px-2 text-ui"
      >
        {index + 1} / {photos.length}
      </p>
    </div>
  );
}
