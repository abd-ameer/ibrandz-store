"use client";

import { useActionState } from "react";
import { Button } from "@/ui/button";
import { reorderPhotosAction, type MediaState } from "../media-actions";

// FR-CAT-008: move a photo one place earlier or later within its colour.
export function PhotoOrder({
  productId,
  colourId,
  ids,
  index,
  name,
}: {
  productId: string;
  colourId: string;
  ids: string[]; // the colour's photos in their order
  index: number;
  name: string; // e.g. "Black photo 1"
}) {
  const [state, action, pending] = useActionState<MediaState, FormData>(reorderPhotosAction, {});
  const swapped = (other: number) => {
    const order = [...ids];
    [order[index], order[other]] = [order[other], order[index]];
    return order.join(",");
  };
  const move = (other: number, text: string, direction: string) => (
    <form action={action}>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="colourId" value={colourId} />
      <input type="hidden" name="order" value={other >= 0 && other < ids.length ? swapped(other) : ""} />
      <Button
        type="submit"
        variant="secondary"
        className="h-btn-sm px-3"
        disabled={pending || other < 0 || other >= ids.length}
        aria-label={`Move ${name} ${direction}`}
      >
        {text}
      </Button>
    </form>
  );
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        {move(index - 1, "Earlier", "earlier")}
        {move(index + 1, "Later", "later")}
      </div>
      {state.error && (
        <p role="alert" className="text-label text-error">
          {state.error}
        </p>
      )}
    </div>
  );
}
