"use client";

import { useEffect, useRef, useState } from "react";
import { formatLKR } from "@/core/money";
import type { ShopProductDetail } from "@/core/shop/product";
import { Button } from "@/ui/button";
import { EXCHANGES_PATH } from "../../../_components/shop-content";
import { ColourPicker } from "./colour-picker";
import { NotifyMeForm } from "./notify-me-form";
import { Gallery } from "./gallery";
import { SizeGuide } from "./size-guide";
import { SizePicker } from "./size-picker";
import { StickyBar } from "./sticky-bar";
import Link from "next/link";

// The product page's choices (FR-CAT-007, FR-CAT-008): the colour switches the gallery and the sizes, the size
// decides between "Add to cart" and "Notify me when back in stock". Price is one for all variants (FR-CAT-005).
// Laptop: the right column is sticky (DES-051). Phone: a sticky bar once the main button scrolls away (DES-052).

export function ProductView({ product }: { product: ShopProductDetail }) {
  const { colours } = product;
  const [colourId, setColourId] = useState(colours[0]?.id);
  const [sizeLabel, setSizeLabel] = useState<string | null>(null);
  const [prompt, setPrompt] = useState(false);
  // The variant whose Notify me form is open: choosing another colour or size closes it (FR-MKT-001).
  const [notifyFor, setNotifyFor] = useState<string | null>(null);
  const sizes = useRef<HTMLDivElement>(null);
  const mainButton = useRef<HTMLDivElement>(null);
  const [mainButtonShown, setMainButtonShown] = useState(true);

  const colour = colours.find((c) => c.id === colourId) ?? colours[0];
  // Sizes follow the colour: a size the new colour does not offer is dropped (FR-CAT-007).
  const size = colour?.sizes.find((s) => s.label === sizeLabel) ?? null;

  useEffect(() => {
    const el = mainButton.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setMainButtonShown(entry!.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, [colour]);

  function scrollToSizes() {
    sizes.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function addToCart() {
    if (!size) {
      setPrompt(true);
      scrollToSizes();
      return;
    }
    // P4: add `size.variantId` to the cart, then the cart drawer (laptop) or "Added to cart" line (phone).
  }

  const soldOutChosen = size?.soldOut === true;
  const action = !size ? "Choose a size" : soldOutChosen ? "Notify me when back in stock" : "Add to cart";

  return (
    <div className="lg:grid lg:grid-cols-2">
      {colour ? <Gallery key={colour.id} photos={colour.photos} name={product.name} /> : null}
      <div className="lg:sticky lg:top-(--header-h) lg:self-start lg:py-16">
        <div className="mx-auto flex w-full flex-col gap-6 px-gutter pt-4 pb-6 lg:max-h-[calc(100dvh-var(--header-h)-4rem)] lg:max-w-(--pdp-panel-w) lg:overflow-y-auto lg:px-1 lg:pt-1">
          <div className="flex flex-col gap-1">
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-body font-medium break-words">{product.name}</h1>
              <p className="shrink-0 text-body">{formatLKR(product.price)}</p>
            </div>
            <p className="text-ui text-grey-text">Fit: {product.fit}</p>
          </div>

          {colour && (
            <>
              <ColourPicker colours={colours} chosen={colour} onChoose={(id) => setColourId(id)} />
              <SizePicker
                ref={sizes}
                colour={colour}
                chosen={size}
                onChoose={(label) => {
                  setSizeLabel(label);
                  setPrompt(false);
                }}
                prompt={prompt}
                sizeGuide={
                  product.sizeChart ? (
                    <SizeGuide chart={product.sizeChart} productName={product.name} />
                  ) : null
                }
              />
              <div ref={mainButton}>
                {soldOutChosen ? (
                  notifyFor === size.variantId ? (
                    <NotifyMeForm key={size.variantId} variantId={size.variantId} />
                  ) : (
                    <Button fullWidth onClick={() => setNotifyFor(size.variantId)}>
                      Notify me when back in stock
                    </Button>
                  )
                ) : (
                  <Button fullWidth onClick={addToCart}>
                    Add to cart
                  </Button>
                )}
              </div>
            </>
          )}

          {product.description && (
            <p className="text-body whitespace-pre-line break-words">{product.description}</p>
          )}

          <div className="flex flex-col gap-1 bg-surface p-4 text-ui">
            <p>Island-wide delivery. Fee shown at checkout.</p>
            <p>
              Exchanges within 7 days of delivery.{" "}
              <Link href={EXCHANGES_PATH} className="underline underline-offset-2">
                Refund Policy
              </Link>
            </p>
          </div>
        </div>
      </div>

      {colour && (
        <StickyBar
          visible={!mainButtonShown}
          price={product.price}
          label={action}
          onClick={() => {
            if (size && !soldOutChosen) return addToCart();
            if (!size) return scrollToSizes();
            // Sold out: open the form and bring it into view.
            setNotifyFor(size.variantId);
            mainButton.current?.scrollIntoView({ behavior: "smooth", block: "center" });
          }}
        />
      )}
    </div>
  );
}
