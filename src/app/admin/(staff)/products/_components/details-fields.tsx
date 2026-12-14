"use client";

import { useId } from "react";
import type { ProductErrors, ProductFormChoices } from "@/core/catalog/products";
import { Select } from "@/ui/select";
import { TextField } from "@/ui/text-field";
import { Textarea } from "@/ui/textarea";

// FR-CAT-004: name, category, price, fit and description.
export type Details = {
  name: string;
  categoryId: string;
  fitId: string;
  price: string;
  description: string;
};

export function DetailsFields({
  values,
  onChange,
  choices,
  errors,
}: {
  values: Details;
  onChange: (change: Partial<Details>) => void;
  choices: ProductFormChoices;
  errors: ProductErrors;
}) {
  // Unique ids: Next keeps the pages you left in the document, hidden (cacheComponents).
  const id = useId();
  return (
    <section className="flex flex-col gap-6" aria-labelledby={id}>
      <h2 id={id} className="text-section font-medium uppercase">
        Details
      </h2>
      <TextField
        id={`${id}-name`}
        label="Name"
        autoComplete="off"
        maxLength={100}
        value={values.name}
        onChange={(e) => onChange({ name: e.target.value })}
        error={errors.name}
      />
      <Select
        id={`${id}-category`}
        label="Category"
        value={values.categoryId}
        onChange={(e) => onChange({ categoryId: e.target.value })}
        error={errors.categoryId}
      >
        <option value="" disabled>
          Choose a category
        </option>
        {choices.categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Select>
      <TextField
        id={`${id}-price`}
        label="Price (LKR, whole rupees)"
        autoComplete="off"
        inputMode="numeric"
        value={values.price}
        onChange={(e) => onChange({ price: e.target.value })}
        error={errors.price}
      />
      <Select
        id={`${id}-fit`}
        label="Fit"
        value={values.fitId}
        onChange={(e) => onChange({ fitId: e.target.value })}
        error={errors.fitId}
      >
        <option value="" disabled>
          Choose a fit
        </option>
        {choices.fits.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name}
          </option>
        ))}
      </Select>
      <Textarea
        id={`${id}-description`}
        label="Description (optional)"
        maxLength={1000}
        value={values.description}
        onChange={(e) => onChange({ description: e.target.value })}
        error={errors.description}
      />
    </section>
  );
}
