"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import type { ProductFormChoices, ProductInput } from "@/core/catalog/products";
import { Button } from "@/ui/button";
import { saveProductAction, type SaveState } from "../actions";
import { DetailsFields, type Details } from "./details-fields";
import { SizesColoursFields, type ColourRow } from "./sizes-colours-fields";

// FR-CAT-004: one form and one Save for the details, sizes and colours, for new and saved products.
// One save, because a move to a category with another size list needs new sizes at the same moment.

export type ProductFormValues = Details & {
  sizes: string[];
  colours: { id?: string; name: string; swatchHex: string | null }[];
};

const rows = (colours: ProductFormValues["colours"]): ColourRow[] =>
  colours.map((c, i) => ({ ...c, key: c.id ?? `new-${i}` }));

const noSubscription = () => () => {};

export function ProductForm({
  productId,
  initial,
  choices,
}: {
  productId: string | null;
  initial: ProductFormValues;
  choices: ProductFormChoices;
}) {
  const { sizes: initialSizes, colours: initialColours, ...initialDetails } = initial;
  const [details, setDetails] = useState<Details>(initialDetails);
  const [sizes, setSizes] = useState(initialSizes);
  const [colours, setColours] = useState(() => rows(initialColours));
  const [state, setState] = useState<SaveState>({});
  const [pending, startTransition] = useTransition();
  // The fields wait for the page's script, so nothing typed before it loads is lost.
  const ready = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

  // Take the saved values again when they change on the server (a save, or a variant switched off or on).
  // Each part on its own, so switching a variant does not undo unsaved typing in the other fields.
  const server = {
    details: JSON.stringify(initialDetails),
    sizes: JSON.stringify(initialSizes),
    colours: JSON.stringify(initialColours),
  };
  const [seen, setSeen] = useState(server);
  if (seen.details !== server.details || seen.sizes !== server.sizes || seen.colours !== server.colours) {
    setSeen(server);
    if (seen.details !== server.details) setDetails(initialDetails);
    if (seen.sizes !== server.sizes) setSizes(initialSizes);
    if (seen.colours !== server.colours) setColours(rows(initialColours));
  }

  const offered = choices.categories.find((c) => c.id === details.categoryId)?.sizes ?? [];

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input: ProductInput = {
      ...details,
      sizes: sizes.filter((s) => offered.includes(s)),
      colours: colours.map(({ id, name, swatchHex }) => ({ id, name, swatchHex })),
    };
    startTransition(async () => {
      // A new product redirects to its page, so nothing comes back.
      setState((await saveProductAction(productId, input)) ?? {});
    });
  }

  const errors = state.errors ?? {};
  const failed = Object.keys(errors).length > 0 || state.error;
  return (
    <form onSubmit={submit} noValidate>
      <fieldset disabled={!ready} className="flex min-w-0 flex-col gap-10">
        <DetailsFields
          values={details}
          onChange={(change) => {
            setState({});
            setDetails((d) => ({ ...d, ...change }));
          }}
          choices={choices}
          errors={errors}
        />
        <SizesColoursFields
          offered={offered}
          sizes={sizes}
          onSizes={(next) => {
            setState({});
            setSizes(next);
          }}
          colours={colours}
          onColours={(next) => {
            setState({});
            setColours(next);
          }}
          errors={errors}
        />
        <div className="flex flex-col gap-3">
          {failed && (
            <p role="alert" className="text-label text-error">
              {state.error ?? "Not saved. Check the fields marked above."}
            </p>
          )}
          {state.saved && (
            <p role="status" className="text-label text-success">
              Saved.
            </p>
          )}
          <Button type="submit" disabled={pending} className="self-start">
            {pending ? "Saving..." : productId ? "Save product" : "Create product"}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
