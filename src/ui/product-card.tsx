import Image from "next/image";
import Link from "next/link";
import { formatLKR } from "@/core/money";
import type { ShopProduct } from "@/core/shop/listing";
import { productPath } from "@/core/shop/paths";
import { NoPhotoBox } from "./no-photo-box";

// DES-040: the product card. The whole card is one link. Used in grids of 2 (phone) and 4 (laptop) across.
// No server-only code: "Load more" renders it in the browser.

const SIZES = "(min-width: 1024px) 25vw, 50vw";
const MAX_SWATCHES = 5;

/** `eager` for the cards on the first screen only; the rest load as they come near (NFR-PERF-003). */
export function ProductCard({ product, eager = false }: { product: ShopProduct; eager?: boolean }) {
  const { name, slug, price, photoUrl, hoverPhotoUrl, firstColour, colourCount, swatches, soldOut } = product;
  return (
    <Link
      href={productPath(slug)}
      data-testid="product-card"
      className="group block h-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black"
    >
      {/* 3:4 box: the space is there before the photo arrives. */}
      <div className="relative aspect-[3/4] overflow-hidden bg-surface">
        {photoUrl ? (
          <Image
            src={photoUrl}
            alt=""
            fill
            sizes={SIZES}
            loading={eager ? "eager" : "lazy"}
            className="object-cover"
          />
        ) : (
          <NoPhotoBox className="absolute inset-0 h-full" />
        )}
        {/* Mouse on a laptop only. Elsewhere it is not displayed, so a lazy image is never downloaded. */}
        {hoverPhotoUrl && (
          <Image
            src={hoverPhotoUrl}
            alt=""
            fill
            sizes={SIZES}
            loading="lazy"
            className="hidden object-cover opacity-0 transition-opacity duration-200 group-hover:opacity-100 lg:pointer-fine:block"
          />
        )}
        {soldOut && (
          <span className="absolute top-4 left-4 text-micro font-medium text-black uppercase">Sold out</span>
        )}
      </div>
      {/* Phone: price last. Laptop: price on the right of the name. */}
      <div className="grid gap-y-1 px-(--card-text-pad) pt-(--card-text-pad) lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-x-2">
        <span className="line-clamp-2 text-ui font-medium break-words">{name}</span>
        <span className="order-last text-ui lg:order-none">{formatLKR(price)}</span>
        {firstColour && (
          <span className="text-ui font-medium text-grey-text lg:col-span-2">{firstColour}</span>
        )}
        {(swatches || colourCount > 1) && (
          <span className="flex flex-wrap items-center gap-1 text-ui text-grey-text lg:col-span-2">
            {swatches?.slice(0, MAX_SWATCHES).map((hex, i) => (
              <span
                key={i}
                aria-hidden
                data-testid="swatch"
                className="size-3 rounded-full border border-line lg:size-[15px]"
                style={{ backgroundColor: hex }}
              />
            ))}
            {swatches && swatches.length > MAX_SWATCHES && <span>+{swatches.length - MAX_SWATCHES}</span>}
            {colourCount > 1 && <span className="font-medium">{colourCount} colours</span>}
          </span>
        )}
      </div>
    </Link>
  );
}
