import "server-only";
import { z } from "zod";
import { roleAllows } from "../auth/permissions";
import { ForbiddenError } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { db } from "../db";
import { Prisma } from "../generated/prisma/client";
import { CATEGORY_CODE_PATTERN } from "./category-code";
import { isSizeListName } from "./size-lists";
import { slugify } from "./slug";

// Categories (FR-CAT-002, FR-CAT-012, FR-CAT-019; 01 §4: Owner and Store Manager).
// The admin action calls requireRole("categories.manage") first; every helper here checks the role again.
// The code is set at creation and nothing here changes it (DEC-173). Rename keeps the code and the slug,
// so SKUs and web addresses stay as they are.

export type CategoryListItem = {
  id: string;
  name: string;
  code: string;
  sizeList: string;
  productCount: number; // Draft and Published
};

export type CategoryErrors = { name?: string; code?: string; sizeList?: string };
export type CreateCategoryResult = { ok: true; id: string } | { ok: false; errors: CategoryErrors };
export type RenameCategoryResult = { ok: true } | { ok: false; error: string };
export type DeleteCategoryResult = { ok: true } | { ok: false; error: string };

const NOT_FOUND = "This category was not found.";
const NAME_TAKEN = "There is already a category with this name.";
const CODE_TAKEN = "Another category already uses this code.";

const nameInput = z.string().trim().min(1, "Enter a name.").max(40, "Use at most 40 characters.");

function assertCategoryManager(actor: SessionStaff): void {
  if (!roleAllows(actor.role, "categories.manage"))
    throw new ForbiddenError("WRONG_ROLE", "categories.manage");
}

function isUniqueViolation(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

/** All categories in menu order. */
export async function listCategories(actor: SessionStaff): Promise<CategoryListItem[]> {
  assertCategoryManager(actor);
  const rows = await db.category.findMany({
    select: {
      id: true,
      name: true,
      code: true,
      sizePreset: { select: { name: true } },
      _count: { select: { products: true } },
    },
    orderBy: [{ position: "asc" }, { name: "asc" }],
  });
  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    code: c.code,
    sizeList: c.sizePreset.name,
    productCount: c._count.products,
  }));
}

/** The first free slug for this name: "shorts", then "shorts-2" (a renamed category keeps its old one). */
async function freeSlug(name: string): Promise<string> {
  const base = slugify(name, "category");
  const rows = await db.category.findMany({
    where: { slug: { startsWith: base } },
    select: { slug: true },
  });
  const taken = new Set(rows.map((r) => r.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

export async function createCategory(
  actor: SessionStaff,
  input: { name: string; code: string; sizeList: string },
): Promise<CreateCategoryResult> {
  assertCategoryManager(actor);
  const errors: CategoryErrors = {};
  const parsedName = nameInput.safeParse(input.name);
  if (!parsedName.success) errors.name = parsedName.error.issues[0].message;
  const code = input.code.trim().toUpperCase();
  if (!CATEGORY_CODE_PATTERN.test(code)) errors.code = "The code must be 3 letters, A to Z.";
  const sizeList = isSizeListName(input.sizeList) ? input.sizeList : null;
  if (!sizeList) errors.sizeList = "Choose a size list.";

  // Two passes: if someone saves the same name, code or slug between the check and the insert, check again.
  for (let attempt = 0; ; attempt++) {
    if (parsedName.success) {
      const nameLower = parsedName.data.toLowerCase();
      if (await db.category.findUnique({ where: { nameLower } })) errors.name = NAME_TAKEN;
    }
    if (!errors.code && (await db.category.findUnique({ where: { code } }))) errors.code = CODE_TAKEN;
    if (!parsedName.success || !sizeList || errors.name || errors.code) return { ok: false, errors };

    const name = parsedName.data;
    const preset = await db.optionPreset.findUniqueOrThrow({ where: { name: sizeList } });
    const last = await db.category.aggregate({ _max: { position: true } });
    try {
      const category = await db.category.create({
        data: {
          name,
          nameLower: name.toLowerCase(),
          slug: await freeSlug(name),
          code,
          sizePresetId: preset.id,
          position: (last._max.position ?? -1) + 1,
        },
      });
      return { ok: true, id: category.id };
    } catch (err) {
      if (!isUniqueViolation(err) || attempt > 0) throw err;
    }
  }
}

export async function renameCategory(
  actor: SessionStaff,
  categoryId: string,
  newName: string,
): Promise<RenameCategoryResult> {
  assertCategoryManager(actor);
  const parsed = nameInput.safeParse(newName);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const name = parsed.data;
  try {
    const { count } = await db.category.updateMany({
      where: { id: categoryId },
      data: { name, nameLower: name.toLowerCase() },
    });
    return count === 1 ? { ok: true } : { ok: false, error: NOT_FOUND };
  } catch (err) {
    if (isUniqueViolation(err)) return { ok: false, error: NAME_TAKEN };
    throw err;
  }
}

/** Deletes an empty category. One with products (Draft or Published) is refused with the count. */
export async function deleteCategory(actor: SessionStaff, categoryId: string): Promise<DeleteCategoryResult> {
  assertCategoryManager(actor);
  return db.$transaction(async (tx) => {
    // The row lock makes a product being added at this moment wait, so the count stays true.
    await tx.$executeRaw`SELECT 1 FROM "Category" WHERE "id" = ${categoryId} FOR UPDATE`;
    const category = await tx.category.findUnique({
      where: { id: categoryId },
      select: { name: true, _count: { select: { products: true } } },
    });
    if (!category) return { ok: false, error: NOT_FOUND } as const;
    const count = category._count.products;
    if (count > 0)
      return {
        ok: false,
        error:
          `${category.name} has ${count} ${count === 1 ? "product" : "products"}. ` +
          `Move ${count === 1 ? "it" : "them"} to another category first.`,
      } as const;
    await tx.category.delete({ where: { id: categoryId } });
    return { ok: true } as const;
  });
}
