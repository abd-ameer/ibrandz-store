import "server-only";
import { z } from "zod";
import { audit } from "../audit";
import { roleAllows, type Permission } from "../auth/permissions";
import { ForbiddenError } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { db } from "../db";
import { Prisma } from "../generated/prisma/client";
import type { ProductStatus } from "../generated/prisma/enums";
import { assertLKR } from "../money";
import { coloursWithoutPhotos } from "./photos";
import { COLOUR_TYPE, SIZE_TYPE } from "./option-types";
import { buildSku, colourCode } from "./sku";
import { slugify } from "./slug";

// Products, sizes, colours and variants (FR-CAT-004, 005, 006, 011, 012, 017, 019; FR-ADM-010).
// 01 §4: Owner and Store Manager (keys "products.manage", "prices.set"). The admin action calls
// requireRole() first; every helper here checks the role again.
// Nothing here writes Variant.stock: a new variant starts at 0 and only applyStockMovement() changes it.
// Products and variants are never deleted (CR-016): a removed size or colour switches its variants off.
// SKUs follow colour renames until the first publish, then never change (CR-017, DEC-180).
// Publish and Hide live in publish.ts: publishedAt is set at the first publish and never cleared.
//
// A size or colour is "on the product" while at least one of its variants is enabled.

/** `"system"`: the import (p2-06), which has no staff session. */
export type ProductActor = SessionStaff | "system";

export type ColourInput = {
  id?: string; // set for a saved colour, so that a rename keeps its code and SKUs
  name: string;
  swatchHex?: string | null; // DEC-155: optional
};

export type ProductInput = {
  name: string;
  categoryId: string;
  fitId: string;
  price: string | number;
  description?: string | null;
  sizes: string[];
  colours: ColourInput[];
};

export type ProductErrors = Partial<
  Record<"name" | "categoryId" | "fitId" | "price" | "description" | "sizes" | "colours", string>
>;

export type CreateProductResult = { ok: true; id: string } | { ok: false; errors: ProductErrors };
export type UpdateProductResult = { ok: true } | { ok: false; errors: ProductErrors; error?: string };
export type SetVariantResult = { ok: true; productId: string } | { ok: false; error: string };

export type ProductListItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  status: ProductStatus;
  noPhotoColours: string[]; // the colours on the product that have no photo (DEC-181)
};

export type ProductDetail = {
  id: string;
  name: string;
  categoryId: string;
  fitId: string;
  price: number;
  description: string;
  status: ProductStatus;
  sizes: string[]; // the sizes on the product, in list order
  colours: { id: string; name: string; swatchHex: string | null }[]; // the colours on the product
  variants: { id: string; sku: string; enabled: boolean; label: string }[]; // all, "Black / M"
};

export type ProductFormChoices = {
  categories: { id: string; name: string; sizes: string[] }[];
  fits: { id: string; name: string }[];
};

const NOT_FOUND = "This product was not found.";
export const MAX_PRICE = 2_147_483_647; // the database column is a 32-bit integer

function assertAllowed(actor: ProductActor, permission: Permission): void {
  if (actor !== "system" && !roleAllows(actor.role, permission))
    throw new ForbiddenError("WRONG_ROLE", permission);
}

// ───────────────────────────── Reading ─────────────────────────────

/** All products, newest first; only Draft or only Published ones with `status` (FR-CAT-011). */
export async function listProducts(
  actor: SessionStaff,
  { status }: { status?: ProductStatus } = {},
): Promise<ProductListItem[]> {
  assertAllowed(actor, "products.manage");
  const rows = await db.product.findMany({
    where: status ? { status } : {},
    select: {
      id: true,
      name: true,
      price: true,
      status: true,
      category: { select: { name: true } },
      options: {
        where: { optionType: { key: COLOUR_TYPE } },
        select: {
          values: { select: { id: true, label: true }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
        },
      },
      variants: { select: { enabled: true, optionValues: { select: { optionValueId: true } } } },
      photos: { select: { optionValueId: true } },
    },
    orderBy: { productNo: "desc" },
  });
  return rows.map(({ category, options, variants, photos, ...p }) => {
    const active = activeValueIds(variants);
    const colours = options.flatMap((o) => o.values).filter((v) => active.has(v.id));
    const missing = coloursWithoutPhotos(
      colours,
      photos.map((photo) => ({ colourId: photo.optionValueId })),
    );
    return { ...p, category: category.name, noPhotoColours: missing.map((c) => c.label) };
  });
}

/** The categories (each with its size list, FR-CAT-019) and fits a product can have. */
export async function getProductFormChoices(actor: SessionStaff): Promise<ProductFormChoices> {
  assertAllowed(actor, "products.manage");
  const [categories, fits] = await Promise.all([
    db.category.findMany({
      select: {
        id: true,
        name: true,
        sizePreset: { select: { values: { select: { label: true }, orderBy: { position: "asc" } } } },
      },
      orderBy: [{ position: "asc" }, { name: "asc" }],
    }),
    db.fit.findMany({ select: { id: true, name: true }, orderBy: { nameLower: "asc" } }),
  ]);
  return {
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      sizes: c.sizePreset.values.map((v) => v.label),
    })),
    fits,
  };
}

const optionsQuery = {
  include: {
    optionType: true,
    values: { orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
  },
  orderBy: { position: "asc" },
} satisfies Prisma.Product$optionsArgs;

const variantsQuery = { include: { optionValues: true } } satisfies Prisma.Product$variantsArgs;

/** The ids of the option values that have at least one enabled variant. */
function activeValueIds(
  variants: { enabled: boolean; optionValues: { optionValueId: string }[] }[],
): Set<string> {
  return new Set(
    variants.filter((v) => v.enabled).flatMap((v) => v.optionValues.map((o) => o.optionValueId)),
  );
}

export async function getProduct(actor: SessionStaff, productId: string): Promise<ProductDetail | null> {
  assertAllowed(actor, "products.manage");
  const product = await db.product.findUnique({
    where: { id: productId },
    include: { options: optionsQuery, variants: variantsQuery },
  });
  if (!product) return null;

  const active = activeValueIds(product.variants);
  const valuesOf = (key: string) =>
    product.options.find((o) => o.optionType.key === key)?.values.filter((v) => active.has(v.id)) ?? [];

  // Variants in the order of their values: all of the first colour's sizes, then the next colour's.
  const order = new Map(
    product.options.flatMap((o) => o.values).map((v, index) => [v.id, { index, label: v.label }]),
  );
  const variants = product.variants
    .map((v) => {
      const values = v.optionValues.map((o) => order.get(o.optionValueId)!).sort((a, b) => a.index - b.index);
      return {
        id: v.id,
        sku: v.sku,
        enabled: v.enabled,
        label: values.map((x) => x.label).join(" / "),
        rank: values.map((x) => String(x.index).padStart(6, "0")).join("-"),
      };
    })
    .sort((a, b) => a.rank.localeCompare(b.rank))
    .map(({ id, sku, enabled, label }) => ({ id, sku, enabled, label }));

  return {
    id: product.id,
    name: product.name,
    categoryId: product.categoryId,
    fitId: product.fitId,
    price: product.price,
    description: product.description ?? "",
    status: product.status,
    sizes: valuesOf(SIZE_TYPE).map((v) => v.label),
    colours: valuesOf(COLOUR_TYPE).map((v) => ({ id: v.id, name: v.label, swatchHex: v.swatchHex })),
    variants,
  };
}

// ───────────────────────────── Checking the input ─────────────────────────────

const text = z.string().catch("");

// The input comes from a browser: anything of the wrong type counts as not filled in.
const shape = z.object({
  name: text,
  categoryId: text,
  fitId: text,
  price: z.union([z.string(), z.number()]).catch(""),
  description: text,
  sizes: z.array(z.string()).catch([]),
  colours: z
    .array(
      z.object({
        id: z.string().optional().catch(undefined),
        name: text,
        swatchHex: z.string().nullish().catch(null),
      }),
    )
    .catch([]),
});

type Colour = { id?: string; name: string; swatchHex: string | null };
type Fields = {
  name: string;
  categoryId: string;
  fitId: string;
  price: number;
  description: string | null;
  sizes: string[];
  colours: Colour[];
};

function checkPrice(price: string | number): { price: number } | { error: string } {
  const raw = String(price).trim();
  if (!raw) return { error: "Enter a price." };
  if (!/^\d+$/.test(raw)) return { error: "Enter the price in whole rupees, for example 2490." };
  const value = Number(raw);
  if (value <= 0) return { error: "The price must be more than 0." };
  if (value > MAX_PRICE) return { error: "This price is too large." };
  return { price: assertLKR(value) };
}

function checkColours(colours: z.infer<typeof shape>["colours"]): { colours: Colour[]; error?: string } {
  const list = colours.map((c) => ({
    id: c.id,
    name: c.name.trim(),
    swatchHex: c.swatchHex?.trim().toLowerCase() || null,
  }));
  if (list.length === 0) return { colours: list, error: "Add at least one colour." };
  const seen = new Set<string>();
  for (const c of list) {
    if (!c.name) return { colours: list, error: "Enter a name for each colour." };
    if (c.name.length > 40) return { colours: list, error: "Use at most 40 characters for a colour name." };
    if (seen.has(c.name.toLowerCase())) return { colours: list, error: `${c.name} is listed twice.` };
    seen.add(c.name.toLowerCase());
    if (c.swatchHex && !/^#[0-9a-f]{6}$/.test(c.swatchHex))
      return { colours: list, error: `Pick the swatch colour of ${c.name} again.` };
  }
  return { colours: list };
}

/** The checks that need no database. `fields` is only complete when `errors` is empty. */
function checkFields(input: ProductInput): { fields: Fields; errors: ProductErrors } {
  const raw = shape.parse(input);
  const errors: ProductErrors = {};

  const name = raw.name.trim();
  if (!name) errors.name = "Enter a name.";
  else if (name.length > 100) errors.name = "Use at most 100 characters.";

  if (!raw.categoryId) errors.categoryId = "Choose a category.";
  if (!raw.fitId) errors.fitId = "Choose a fit.";

  const price = checkPrice(raw.price);
  if ("error" in price) errors.price = price.error;

  const description = raw.description.replace(/\r\n?/g, "\n").trim();
  if (description.length > 1000) errors.description = "Use at most 1,000 characters.";

  const sizes = [...new Set(raw.sizes)];
  if (sizes.length === 0) errors.sizes = "Choose at least one size.";

  const { colours, error } = checkColours(raw.colours);
  if (error) errors.colours = error;

  return {
    fields: {
      name,
      categoryId: raw.categoryId,
      fitId: raw.fitId,
      price: "price" in price ? price.price : 0,
      description: description || null,
      sizes,
      colours,
    },
    errors,
  };
}

type SizeValue = { label: string; code: string; position: number };

/**
 * The checks against the database, inside the saving transaction. The share locks make a delete of the
 * category or fit wait until the product is saved.
 */
async function checkReferences(tx: Prisma.TransactionClient, fields: Fields, errors: ProductErrors) {
  await tx.$executeRaw`SELECT 1 FROM "Category" WHERE "id" = ${fields.categoryId} FOR SHARE`;
  await tx.$executeRaw`SELECT 1 FROM "Fit" WHERE "id" = ${fields.fitId} FOR SHARE`;
  const category = await tx.category.findUnique({
    where: { id: fields.categoryId },
    select: { code: true, sizePreset: { select: { values: { orderBy: { position: "asc" } } } } },
  });
  const fit = await tx.fit.findUnique({ where: { id: fields.fitId }, select: { id: true } });
  if (!category) errors.categoryId ??= "Choose a category.";
  if (!fit) errors.fitId ??= "Choose a fit.";

  let sizes: SizeValue[] = [];
  if (category) {
    const list = category.sizePreset.values;
    const outside = fields.sizes.filter((s) => !list.some((v) => v.label === s));
    if (outside.length > 0) errors.sizes = `Not in this category's size list: ${outside.join(", ")}.`;
    sizes = list.filter((v) => fields.sizes.includes(v.label));
  }
  return { categoryCode: category?.code ?? "", sizes };
}

// ───────────────────────────── Options and variants ─────────────────────────────

class Refused extends Error {
  constructor(readonly errors: ProductErrors) {
    super("Product not saved");
  }
}

/**
 * Makes the product's colours, sizes and variants match the input: creates the missing variants (stock 0),
 * switches off those of a removed size or colour, and switches on those of one that was added back.
 * Combinations staff switched off stay off. No variant is ever deleted. While `publishedAt` is empty, a
 * renamed colour gets a new code and its variants new SKUs (DEC-180); after that no code or SKU changes.
 */
async function saveOptions(
  tx: Prisma.TransactionClient,
  product: { id: string; productNo: number; publishedAt: Date | null },
  categoryCode: string,
  sizes: SizeValue[],
  colours: Colour[],
): Promise<void> {
  const types = await tx.optionType.findMany({ where: { key: { in: [COLOUR_TYPE, SIZE_TYPE] } } });
  const colourType = types.find((t) => t.key === COLOUR_TYPE);
  const sizeType = types.find((t) => t.key === SIZE_TYPE);
  if (!colourType || !sizeType) throw new Error("Option types are missing: run npm run db:seed");

  const [colourOption, sizeOption] = await Promise.all(
    [colourType, sizeType].map((type) =>
      tx.productOption.upsert({
        where: { productId_optionTypeId: { productId: product.id, optionTypeId: type.id } },
        update: {},
        create: { productId: product.id, optionTypeId: type.id, position: type.position },
        include: { values: true },
      }),
    ),
  );
  const variants = await tx.variant.findMany({ where: { productId: product.id }, ...variantsQuery });
  const wasActive = activeValueIds(variants);

  const sizeValues = [];
  for (const size of sizes) {
    const data = { position: size.position };
    const existing = sizeOption.values.find((v) => v.label === size.label);
    sizeValues.push(
      existing
        ? await tx.productOptionValue.update({ where: { id: existing.id }, data })
        : await tx.productOptionValue.create({
            data: { productOptionId: sizeOption.id, label: size.label, code: size.code, ...data },
          }),
    );
  }

  // Match each colour to a saved one: by id (a rename), else by name (added back after removal).
  const saved = colourOption.values;
  const byId = colours.map((c) => saved.find((v) => v.id === c.id));
  const claimed = new Set(byId.flatMap((v) => v?.id ?? []));
  const matches = colours.map((c, i) => {
    if (byId[i]) return byId[i];
    const found = saved.find((v) => !claimed.has(v.id) && v.label.toLowerCase() === c.name.toLowerCase());
    if (found) claimed.add(found.id);
    return found;
  });
  const taken = colours.find((c) =>
    saved.some((v) => !claimed.has(v.id) && v.label.toLowerCase() === c.name.toLowerCase()),
  );
  if (taken) throw new Refused({ colours: `A removed colour is already called ${taken.name}.` });

  const renamed = matches.flatMap((value, i) => (value && value.label !== colours[i].name ? [value] : []));
  const recoded = new Set(product.publishedAt ? [] : renamed.map((v) => v.id));
  // Labels and codes are unique per product, so these step aside first (two colours may swap names).
  for (const { id } of renamed) {
    await tx.productOptionValue.update({
      where: { id },
      data: { label: `~${id}`, code: recoded.has(id) ? `~${id}` : undefined },
    });
  }
  // The codes in use, removed colours included: their variants keep their SKUs.
  const codes = saved.filter((v) => !recoded.has(v.id)).map((v) => v.code);
  const newCode = (name: string) => {
    const code = colourCode(name, codes);
    codes.push(code);
    return code;
  };
  const colourValues = [];
  for (const [position, colour] of colours.entries()) {
    const data = { label: colour.name, swatchHex: colour.swatchHex, position };
    const existing = matches[position];
    if (existing) {
      const code = recoded.has(existing.id) ? newCode(colour.name) : undefined;
      colourValues.push(
        await tx.productOptionValue.update({ where: { id: existing.id }, data: { ...data, code } }),
      );
    } else {
      colourValues.push(
        await tx.productOptionValue.create({
          data: { productOptionId: colourOption.id, code: newCode(colour.name), ...data },
        }),
      );
    }
  }

  // DEC-180: rewrite the SKUs of the variants of each colour whose code changed.
  const changedCodes = new Map(
    colourValues
      .filter((v) => recoded.has(v.id) && v.code !== saved.find((s) => s.id === v.id)?.code)
      .map((v) => [v.id, v.code]),
  );
  const resku = variants.filter((v) => v.optionValues.some((o) => changedCodes.has(o.optionValueId)));
  // SKUs are unique, so they step aside first too (swapped names swap SKUs).
  for (const { id } of resku) await tx.variant.update({ where: { id }, data: { sku: `~${id}` } });
  for (const variant of resku) {
    const ids = variant.optionValues.map((o) => o.optionValueId);
    const colourId = ids.find((id) => changedCodes.has(id))!;
    const size = sizeOption.values.find((v) => ids.includes(v.id))!;
    // The category code stays the one already in the SKU, also after a move to another category.
    const sku = buildSku(variant.sku.split("-")[0], product.productNo, [
      { code: changedCodes.get(colourId)!, typePosition: colourType.position },
      { code: size.code, typePosition: sizeType.position },
    ]);
    await tx.variant.update({ where: { id: variant.id }, data: { sku } });
  }

  const selected = new Set([...colourValues, ...sizeValues].map((v) => v.id));
  const switchOff: string[] = [];
  const switchOn: string[] = [];
  for (const variant of variants) {
    const ids = variant.optionValues.map((o) => o.optionValueId);
    if (ids.some((id) => wasActive.has(id) && !selected.has(id))) switchOff.push(variant.id);
    else if (ids.some((id) => !wasActive.has(id)) && ids.every((id) => selected.has(id)))
      switchOn.push(variant.id);
  }
  await tx.variant.updateMany({ where: { id: { in: switchOff } }, data: { enabled: false } });
  await tx.variant.updateMany({ where: { id: { in: switchOn } }, data: { enabled: true } });

  const exists = new Set(
    variants.map((v) =>
      v.optionValues
        .map((o) => o.optionValueId)
        .sort()
        .join(),
    ),
  );
  for (const colour of colourValues) {
    for (const size of sizeValues) {
      if (exists.has([colour.id, size.id].sort().join())) continue;
      await tx.variant.create({
        data: {
          productId: product.id,
          sku: buildSku(categoryCode, product.productNo, [
            { code: colour.code, typePosition: colourType.position },
            { code: size.code, typePosition: sizeType.position },
          ]),
          optionValues: { create: [{ optionValueId: colour.id }, { optionValueId: size.id }] },
        },
      });
    }
  }
}

// ───────────────────────────── Saving ─────────────────────────────

/** The first free slug for this name: "linen-shirt", then "linen-shirt-2". A rename keeps the slug. */
async function freeSlug(tx: Prisma.TransactionClient, name: string): Promise<string> {
  const base = slugify(name, "product");
  const rows = await tx.product.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } });
  const taken = new Set(rows.map((r) => r.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

const isUniqueViolation = (err: unknown) =>
  err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";

export type CreateProductOptions = {
  /**
   * Runs inside the saving transaction, after the variants exist (all at stock 0): the import (p2-06) adds
   * the starting stock there with applyStockMovement(), so product and stock commit together. May run twice
   * (see the slug retry below): it must only use `tx`.
   */
  onCreated?: (tx: Prisma.TransactionClient, productId: string) => Promise<void>;
};

/** Creates a Draft product (FR-CAT-011) with its variants. The first price is not a price change. */
export async function createProduct(
  actor: ProductActor,
  input: ProductInput,
  { onCreated }: CreateProductOptions = {},
): Promise<CreateProductResult> {
  assertAllowed(actor, "products.manage");
  assertAllowed(actor, "prices.set");
  const { fields, errors } = checkFields(input);

  // Two passes: another product may take the same slug between the check and the insert.
  for (let attempt = 0; ; attempt++) {
    try {
      const id = await db.$transaction(async (tx) => {
        const { categoryCode, sizes } = await checkReferences(tx, fields, errors);
        if (Object.keys(errors).length > 0) throw new Refused(errors);
        const { name, categoryId, fitId, price, description } = fields;
        const product = await tx.product.create({
          data: { name, slug: await freeSlug(tx, name), categoryId, fitId, price, description },
        });
        await saveOptions(tx, product, categoryCode, sizes, fields.colours);
        await onCreated?.(tx, product.id);
        return product.id;
      });
      return { ok: true, id };
    } catch (err) {
      if (err instanceof Refused) return { ok: false, errors: err.errors };
      if (!isUniqueViolation(err) || attempt > 0) throw err;
    }
  }
}

/**
 * Saves the fields, sizes and colours of a product. A price change writes a PriceChange row (FR-ADM-010)
 * and an audit row (FR-ROL-002) in the same transaction.
 */
export async function updateProduct(
  actor: SessionStaff,
  productId: string,
  input: ProductInput,
): Promise<UpdateProductResult> {
  assertAllowed(actor, "products.manage");
  const { fields, errors } = checkFields(input);
  try {
    return await db.$transaction(async (tx) => {
      // One save of a product at a time: the old price and the variants read here stay true.
      await tx.$executeRaw`SELECT 1 FROM "Product" WHERE "id" = ${productId} FOR UPDATE`;
      const product = await tx.product.findUnique({
        where: { id: productId },
        select: { id: true, productNo: true, price: true, publishedAt: true },
      });
      if (!product) return { ok: false, errors: {}, error: NOT_FOUND } as const;
      const { categoryCode, sizes } = await checkReferences(tx, fields, errors);
      if (Object.keys(errors).length > 0) throw new Refused(errors);

      const { name, categoryId, fitId, price, description } = fields;
      await tx.product.update({
        where: { id: productId },
        data: { name, categoryId, fitId, price, description },
      });
      if (price !== product.price) {
        assertAllowed(actor, "prices.set");
        await tx.priceChange.create({
          data: { productId, oldPrice: product.price, newPrice: price, staffId: actor.staffId },
        });
        await audit(tx, {
          staffId: actor.staffId,
          action: "price.change",
          entityType: "Product",
          entityId: productId,
          before: { price: product.price },
          after: { price },
        });
      }
      await saveOptions(tx, product, categoryCode, sizes, fields.colours);
      return { ok: true } as const;
    });
  } catch (err) {
    if (err instanceof Refused) return { ok: false, errors: err.errors };
    throw err;
  }
}

/** Switches one size and colour combination off or on (FR-CAT-006). Its stock and SKU stay. */
export async function setVariantEnabled(
  actor: SessionStaff,
  variantId: string,
  enabled: boolean,
): Promise<SetVariantResult> {
  assertAllowed(actor, "products.manage");
  const missing = { ok: false, error: "This combination was not found." } as const;
  const found = await db.variant.findUnique({ where: { id: variantId }, select: { productId: true } });
  if (!found) return missing;
  const { productId } = found;

  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT 1 FROM "Product" WHERE "id" = ${productId} FOR UPDATE`;
    if (enabled) {
      const size = await tx.productOptionValue.findFirst({
        where: {
          variants: { some: { variantId } },
          productOption: { optionType: { key: SIZE_TYPE } },
        },
        select: { label: true },
      });
      const { category } = await tx.product.findUniqueOrThrow({
        where: { id: productId },
        select: { category: { select: { sizePreset: { select: { values: true } } } } },
      });
      // FR-CAT-019: after a move to another category, the old sizes cannot come back.
      if (size && !category.sizePreset.values.some((v) => v.label === size.label))
        return { ok: false, error: `Size ${size.label} is not in this category's size list.` } as const;
    }
    await tx.variant.update({ where: { id: variantId }, data: { enabled } });
    return { ok: true, productId } as const;
  });
}
