"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRef } from "react";

// DES-020 row 2: a row of cards that scrolls inside itself (invariant 9). Swipe on a phone; Previous and Next
// arrows on a laptop. The cards come in as children, rendered on the server.
const ARROW =
  "flex size-tap cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black";

export function NewInCarousel({ children }: Readonly<{ children: React.ReactNode }>) {
  const row = useRef<HTMLUListElement>(null);

  function scroll(direction: 1 | -1) {
    const el = row.current;
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
  }

  return (
    <div className="relative">
      <ul
        ref={row}
        data-testid="new-in-row"
        className="flex snap-x snap-mandatory gap-x-(--grid-gap-x) overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
      <div className="hidden items-center justify-end pt-2 pr-3 lg:flex">
        <button type="button" aria-label="Previous" onClick={() => scroll(-1)} className={ARROW}>
          <ArrowLeft size={18} strokeWidth={1.25} aria-hidden />
        </button>
        <button type="button" aria-label="Next" onClick={() => scroll(1)} className={ARROW}>
          <ArrowRight size={18} strokeWidth={1.25} aria-hidden />
        </button>
      </div>
    </div>
  );
}
