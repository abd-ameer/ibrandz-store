import Image from "next/image";
import { useId } from "react";
import { MAX_PHOTOS_PER_COLOUR, type ProductPhotoItem } from "@/core/catalog/photos";
import type { ProductDetail } from "@/core/catalog/products";
import { ImageUpload } from "@/ui/image-upload";
import { RemoveImageButton } from "../../../_components/remove-image-button";
import { addPhotoAction, removePhotoAction } from "../media-actions";
import { PhotoOrder } from "./photo-order";

// FR-CAT-008: each colour has its own set of up to 6 photos, in the order staff set.
export function PhotosSection({
  productId,
  published,
  colours,
  photos,
}: {
  productId: string;
  published: boolean;
  colours: ProductDetail["colours"];
  photos: ProductPhotoItem[];
}) {
  const id = useId();
  return (
    <section className="flex flex-col gap-6" aria-labelledby={id}>
      <div className="flex flex-col gap-2">
        <h2 id={id} className="text-section font-medium uppercase">
          Photos
        </h2>
        <p className="text-label text-grey-text">
          Up to {MAX_PHOTOS_PER_COLOUR} photos per colour: JPG, PNG or WEBP, 5 MB each. The first photo of the
          first colour shows in product lists.
        </p>
      </div>
      {colours.map((colour) => {
        const own = photos.filter((p) => p.colourId === colour.id);
        const ids = own.map((p) => p.id);
        return (
          <div
            key={colour.id}
            role="group"
            aria-labelledby={`${id}-${colour.id}`}
            className="flex flex-col gap-4 border-t border-line pt-4"
          >
            <h3 id={`${id}-${colour.id}`} className="break-words text-body font-medium">
              {colour.name}{" "}
              <span className="text-label text-grey-text">
                {own.length} of {MAX_PHOTOS_PER_COLOUR}
              </span>
            </h3>
            {own.length > 0 && (
              <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
                {own.map((photo, index) => {
                  const name = `${colour.name} photo ${index + 1}`;
                  return (
                    <li key={photo.id} className="flex flex-col gap-2" data-testid="photo-tile">
                      <Image
                        src={photo.url}
                        alt={name}
                        width={photo.width}
                        height={photo.height}
                        sizes="(max-width: 768px) 50vw, 240px"
                        className="h-auto w-full bg-surface"
                      />
                      <PhotoOrder
                        productId={productId}
                        colourId={colour.id}
                        ids={ids}
                        index={index}
                        name={name}
                      />
                      <RemoveImageButton
                        action={removePhotoAction}
                        fields={{ photoId: photo.id }}
                        label={`Remove ${name}`}
                        title="Remove photo"
                        message={
                          `Remove ${name}? This cannot be undone.` +
                          // DEC-181: allowed on a published product, with a warning.
                          (published && own.length === 1
                            ? `\nThis is ${colour.name}'s last photo. ${colour.name} will show without a photo on the live site.`
                            : "")
                        }
                      />
                    </li>
                  );
                })}
              </ul>
            )}
            {own.length < MAX_PHOTOS_PER_COLOUR && (
              <ImageUpload
                label={`Add a photo for ${colour.name}`}
                submitLabel="Upload photo"
                action={addPhotoAction}
              >
                <input type="hidden" name="productId" value={productId} />
                <input type="hidden" name="colourId" value={colour.id} />
              </ImageUpload>
            )}
          </div>
        );
      })}
    </section>
  );
}
