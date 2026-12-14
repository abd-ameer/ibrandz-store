// Test fixture: a ProductPhoto row with a fake storage key, no upload (FR-CAT-008). Works in Vitest and
// Playwright (uses testDb(), not the app's `db`). deleteTestProducts() removes the rows.
import { randomBytes } from "node:crypto";
import { COLOUR_TYPE } from "../catalog/option-types";
import { testDb } from "./staff";

export type TestPhoto = { id: string; colourId: string; storageKey: string };

/** Adds a photo after the colour's last one. `colour` is its name; without it, the product's first colour. */
export async function createTestPhoto({
  productId,
  colour,
}: {
  productId: string;
  colour?: string;
}): Promise<TestPhoto> {
  const db = testDb();
  const value = await db.productOptionValue.findFirstOrThrow({
    where: { label: colour, productOption: { productId, optionType: { key: COLOUR_TYPE } } },
    orderBy: { position: "asc" },
    select: { id: true },
  });
  const last = await db.productPhoto.aggregate({
    where: { optionValueId: value.id },
    _max: { position: true },
  });
  const photo = await db.productPhoto.create({
    data: {
      productId,
      optionValueId: value.id,
      storageKey: `test/photo-${randomBytes(6).toString("hex")}.jpg`,
      sizes: {},
      width: 1200,
      height: 1500,
      position: (last._max.position ?? -1) + 1,
    },
  });
  return { id: photo.id, colourId: value.id, storageKey: photo.storageKey };
}
