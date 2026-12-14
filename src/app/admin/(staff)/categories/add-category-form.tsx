"use client";

import { useActionState, useState } from "react";
import { suggestCategoryCode } from "@/core/catalog/category-code";
import { SIZE_LIST_NAMES, SIZE_LISTS } from "@/core/catalog/size-lists";
import { Button } from "@/ui/button";
import { Select } from "@/ui/select";
import { TextField } from "@/ui/text-field";
import { addCategoryAction, type AddCategoryState } from "./actions";

// FR-CAT-002, FR-CAT-012, FR-CAT-019: name, code (pre-filled from the name, DEC-173) and size list.
export function AddCategoryForm() {
  const [state, action, pending] = useActionState<AddCategoryState, FormData>(addCategoryAction, {});
  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      {/* A new key after each added category empties the fields. */}
      <Fields key={state.added?.id ?? "new"} state={state} />
      {state.added && (
        <p role="status" className="text-label text-success" data-testid="category-added">
          Added {state.added.name}.
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Saving..." : "Add category"}
      </Button>
    </form>
  );
}

function Fields({ state }: { state: AddCategoryState }) {
  const [name, setName] = useState(state.values?.name ?? "");
  const [code, setCode] = useState(state.values?.code ?? "");
  // Once staff type their own code, the name no longer changes it.
  const [ownCode, setOwnCode] = useState(false);

  return (
    <>
      <TextField
        id="category-name"
        name="name"
        label="Name"
        autoComplete="off"
        required
        maxLength={40}
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          if (!ownCode) setCode(suggestCategoryCode(e.target.value));
        }}
        error={state.errors?.name}
      />
      <div className="flex flex-col gap-2">
        <TextField
          id="category-code"
          name="code"
          label="Code (3 letters)"
          autoComplete="off"
          autoCapitalize="characters"
          required
          maxLength={3}
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            setOwnCode(true);
          }}
          error={state.errors?.code}
        />
        <p className="text-label text-grey-text">Used in SKUs. It cannot be changed after saving.</p>
      </div>
      <Select
        id="category-size-list"
        name="sizeList"
        label="Size list"
        required
        // The form is reset after each submit; the key keeps the chosen list when there is an error.
        key={state.values?.sizeList ?? ""}
        defaultValue={state.values?.sizeList ?? ""}
        error={state.errors?.sizeList}
      >
        <option value="" disabled>
          Choose a size list
        </option>
        {SIZE_LIST_NAMES.map((list) => (
          <option key={list} value={list}>
            {list} ({SIZE_LISTS[list][0]} to {SIZE_LISTS[list].at(-1)})
          </option>
        ))}
      </Select>
    </>
  );
}
