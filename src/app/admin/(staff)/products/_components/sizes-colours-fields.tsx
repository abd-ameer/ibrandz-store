"use client";

import { useId, useRef } from "react";
import type { ProductErrors } from "@/core/catalog/products";
import { Button } from "@/ui/button";
import { TextField } from "@/ui/text-field";

// FR-CAT-006, FR-CAT-019, DEC-155: the sizes of the category's size list, and the colours.
export type ColourRow = { key: string; id?: string; name: string; swatchHex: string | null };

const CHECK = "h-5 w-5 accent-black";

export function SizesColoursFields({
  offered,
  sizes,
  onSizes,
  colours,
  onColours,
  errors,
}: {
  offered: string[];
  sizes: string[];
  onSizes: (sizes: string[]) => void;
  colours: ColourRow[];
  onColours: (colours: ColourRow[]) => void;
  errors: ProductErrors;
}) {
  const id = useId(); // unique: a hidden page may hold the same form (cacheComponents)
  const added = useRef(0);
  const change = (key: string, next: Partial<ColourRow>) =>
    onColours(colours.map((c) => (c.key === key ? { ...c, ...next } : c)));

  return (
    <section className="flex flex-col gap-6" aria-labelledby={id}>
      <h2 id={id} className="text-section font-medium uppercase">
        Sizes and colours
      </h2>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-label font-medium">Sizes</legend>
        {offered.length === 0 ? (
          <p className="text-body text-grey-text">Choose a category to see its sizes.</p>
        ) : (
          <div className="flex flex-wrap gap-x-5">
            {offered.map((size) => (
              <label key={size} className="inline-flex min-h-tap min-w-tap items-center gap-2 text-body">
                <input
                  type="checkbox"
                  className={CHECK}
                  checked={sizes.includes(size)}
                  onChange={(e) =>
                    onSizes(e.target.checked ? [...sizes, size] : sizes.filter((s) => s !== size))
                  }
                />
                {size}
              </label>
            ))}
          </div>
        )}
        {errors.sizes && <p className="text-label text-error">{errors.sizes}</p>}
      </fieldset>

      <div className="flex flex-col gap-4">
        <ul className="flex flex-col border-t border-line">
          {colours.map((c, i) => (
            <li
              key={c.key}
              className="flex flex-col gap-3 border-b border-line py-4"
              data-testid="colour-row"
            >
              <TextField
                id={`${id}-${c.key}`}
                label={`Colour ${i + 1} name`}
                autoComplete="off"
                maxLength={40}
                value={c.name}
                onChange={(e) => change(c.key, { name: e.target.value })}
              />
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <label className="inline-flex min-h-tap items-center gap-2 text-body">
                  <input
                    type="checkbox"
                    className={CHECK}
                    checked={c.swatchHex !== null}
                    onChange={(e) => change(c.key, { swatchHex: e.target.checked ? "#141414" : null })}
                  />
                  Swatch colour
                </label>
                {c.swatchHex !== null && (
                  <input
                    type="color"
                    aria-label={`Swatch of colour ${i + 1}`}
                    className="h-11 w-16 rounded-sm bg-surface p-1"
                    value={c.swatchHex}
                    onChange={(e) => change(c.key, { swatchHex: e.target.value })}
                  />
                )}
                <Button
                  variant="secondary"
                  className="ml-auto h-btn-sm px-4"
                  aria-label={`Remove colour ${i + 1}`}
                  disabled={colours.length === 1}
                  onClick={() => onColours(colours.filter((x) => x.key !== c.key))}
                >
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
        {errors.colours && <p className="text-label text-error">{errors.colours}</p>}
        <Button
          variant="secondary"
          className="h-btn-sm self-start px-4"
          onClick={() =>
            onColours([...colours, { key: `added-${++added.current}`, name: "", swatchHex: null }])
          }
        >
          Add colour
        </Button>
      </div>
    </section>
  );
}
