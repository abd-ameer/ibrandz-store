import { access } from "node:fs/promises";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { authorize } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { createTestPhoto } from "../test/photo";
import { NoPhotoBox } from "@/ui/no-photo-box";
import { createTestProduct, deleteTestProducts } from "../test/product";
import { createTestSession, createTestStaff, deleteTestStaff, testDb } from "../test/staff";
import { MAX_UPLOAD_BYTES, storage } from "../storage";
import {
  addProductPhotos,
  coloursWithoutPhotos,
  listingPhotoFor,
  listProductPhotos,
  removeProductPhoto,
  reorderProductPhotos,
  type PhotoFile,
} from "./photos";
import { getProduct, listProducts } from "./products";

// Photos per colour on the real Postgres, with local disk storage (no network).
const UPLOADS = path.join(process.cwd(), "uploads");

// 1x1 PNG and GIF
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
const GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");
const png: PhotoFile = { bytes: PNG, contentType: "image/png" };

let actor: SessionStaff;
const staff: string[] = [];

beforeAll(async () => {
  const { id } = await createTestStaff({ role: "STORE_MANAGER" });
  staff.push(id);
  actor = await authorize(await createTestSession(id), "products.manage");
});

const products: string[] = [];

async function deleteUploads() {
  const rows = await testDb().productPhoto.findMany({ where: { productId: { in: products } } });
  await Promise.all(rows.map((p) => storage().delete(p.storageKey)));
}

afterAll(async () => {
  await deleteUploads();
  await deleteTestProducts();
  await deleteTestStaff(staff);
});

async function product(colours = ["Black", "White"]) {
  const { id } = await createTestProduct({ colours });
  products.push(id);
  const values = await testDb().productOptionValue.findMany({
    where: { productOption: { productId: id }, label: { in: colours } },
  });
  return { id, colourIds: colours.map((c) => values.find((v) => v.label === c)!.id) };
}

const keysOf = async (colourId: string) =>
  (
    await testDb().productPhoto.findMany({ where: { optionValueId: colourId }, orderBy: { position: "asc" } })
  ).map((p) => p.storageKey);

const exists = (key: string) =>
  access(path.join(UPLOADS, key)).then(
    () => true,
    () => false,
  );

async function add(productId: string, colourId: string, count: number): Promise<string[]> {
  const result = await addProductPhotos(actor, productId, colourId, Array<PhotoFile>(count).fill(png));
  if (!result.ok) throw new Error(result.error);
  return result.ids;
}

describe("FR-CAT-008 photos per colour", () => {
  it("FR-CAT-008 refuses a 7th photo for one colour, and another colour can still take 6", async () => {
    const { id, colourIds } = await product();
    const [black, white] = colourIds;
    await add(id, black, 6);
    expect(await addProductPhotos(actor, id, black, [png])).toEqual({
      ok: false,
      error: "A colour can have up to 6 photos.",
    });
    await add(id, white, 6);
    expect(await keysOf(black)).toHaveLength(6);
    expect(await keysOf(white)).toHaveLength(6);
  });

  it("FR-CAT-008 keeps the limit of 6 when two uploads run at once", async () => {
    const { id, colourIds } = await product(["Black"]);
    await add(id, colourIds[0], 5);
    const results = await Promise.all([1, 2].map(() => addProductPhotos(actor, id, colourIds[0], [png])));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(await keysOf(colourIds[0])).toHaveLength(6);
  });

  it("FR-CAT-008 refuses a GIF and a file over 5 MB with a message, and adds nothing", async () => {
    const { id, colourIds } = await product(["Black"]);
    const gif = { bytes: GIF, contentType: "image/gif" };
    const big = { bytes: Buffer.concat([PNG, Buffer.alloc(MAX_UPLOAD_BYTES)]), contentType: "image/png" };
    expect(await addProductPhotos(actor, id, colourIds[0], [gif])).toEqual({
      ok: false,
      error: "Please upload a JPG, PNG or WEBP photo.",
    });
    // The good file sent with the bad one is not kept either.
    expect(await addProductPhotos(actor, id, colourIds[0], [png, big])).toEqual({
      ok: false,
      error: "This photo is bigger than 5 MB. Please upload a smaller one.",
    });
    expect(await keysOf(colourIds[0])).toHaveLength(0);
  });

  it("FR-CAT-008 refuses a colour of another product", async () => {
    const one = await product(["Black"]);
    const other = await product(["Black"]);
    expect(await addProductPhotos(actor, one.id, other.colourIds[0], [png])).toEqual({
      ok: false,
      error: "This colour was not found.",
    });
  });

  it("FR-CAT-008 keeps the order staff set", async () => {
    const { id, colourIds } = await product();
    const [black, white] = colourIds;
    const [a, b, c] = await add(id, black, 3);
    const other = await createTestPhoto({ productId: id, colour: "White" });

    expect(await reorderProductPhotos(actor, id, black, [c, a, b])).toEqual({ ok: true });
    const listed = await listProductPhotos(actor, id);
    expect(listed.filter((p) => p.colourId === black).map((p) => p.id)).toEqual([c, a, b]);
    expect(listed.filter((p) => p.colourId === white).map((p) => p.id)).toEqual([other.id]);
    expect(listed[0]).toMatchObject({ width: 1, height: 1 });

    const changed = { ok: false, error: "The photos have changed. Reload the page and try again." };
    expect(await reorderProductPhotos(actor, id, black, [c, a])).toEqual(changed);
    expect(await reorderProductPhotos(actor, id, black, [c, a, a])).toEqual(changed);
    expect(await reorderProductPhotos(actor, id, black, [c, a, other.id])).toEqual(changed);

    // A new photo goes last.
    const [d] = await add(id, black, 1);
    const after = (await listProductPhotos(actor, id)).filter((p) => p.colourId === black);
    expect(after.map((p) => p.id)).toEqual([c, a, b, d]);
  });

  it("FR-CAT-008 removing a photo deletes its stored file", async () => {
    const { id, colourIds } = await product(["Black"]);
    const [first] = await add(id, colourIds[0], 2);
    const [removed, kept] = await keysOf(colourIds[0]);
    expect(await exists(removed)).toBe(true);

    expect(await removeProductPhoto(actor, first)).toEqual({ ok: true, productId: id });
    expect(await exists(removed)).toBe(false);
    expect(await exists(kept)).toBe(true);
    expect(await keysOf(colourIds[0])).toEqual([kept]);
    expect(await removeProductPhoto(actor, first)).toEqual({ ok: false, error: "This photo was not found." });
  });

  it("FR-CAT-008 lets the last photo of a published product's colour be removed (DEC-181)", async () => {
    const { id, colourIds } = await product();
    const [black] = colourIds;
    const [only] = await add(id, black, 1);
    await createTestPhoto({ productId: id, colour: "White" });
    await testDb().product.update({ where: { id }, data: { status: "PUBLISHED", publishedAt: new Date() } });
    const noPhotos = async () => (await listProducts(actor)).find((p) => p.id === id)!.noPhotoColours;
    expect(await noPhotos()).toEqual([]);

    expect(await removeProductPhoto(actor, only)).toEqual({ ok: true, productId: id });
    const after = (await getProduct(actor, id))!;
    expect(after.status).toBe("PUBLISHED");
    // Black stays on sale: its variant is still switched on.
    expect(after.variants.filter((v) => v.label.startsWith("Black")).map((v) => v.enabled)).toEqual([true]);
    const missing = coloursWithoutPhotos(after.colours, await listProductPhotos(actor, id));
    expect(missing.map((c) => c.name)).toEqual(["Black"]);
    expect(await noPhotos()).toEqual(["Black"]);
  });

  it("FR-CAT-008 shows a plain grey 4:5 box for a colour without photos", () => {
    const box = renderToStaticMarkup(createElement(NoPhotoBox));
    expect(box).toContain("aspect-[4/5]");
    expect(box).toContain("bg-surface"); // #F7F7F7
    expect(box).not.toContain("<img");
  });

  it("FR-CAT-008 the listing card uses the first colour that has a photo, else none", async () => {
    const { id, colourIds } = await product();
    const [black, white] = colourIds;
    const pick = async () => listingPhotoFor(colourIds, await listProductPhotos(actor, id));
    expect(await pick()).toBeNull();

    const [first, second] = await add(id, white, 2);
    expect(await pick()).toMatchObject({ id: first, colourId: white }); // Black, the first colour, has none
    await reorderProductPhotos(actor, id, white, [second, first]);
    expect(await pick()).toMatchObject({ id: second });

    const [front] = await add(id, black, 1);
    expect(await pick()).toMatchObject({ id: front, colourId: black });
  });
});
