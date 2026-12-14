import "server-only";
import { z } from "zod";
import { roleAllows } from "../auth/permissions";
import { ForbiddenError } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { db } from "../db";
import { Prisma } from "../generated/prisma/client";

// Fits (FR-CAT-010; 01 §4: Owner and Store Manager, key "fits.add").
// The admin action calls requireRole("fits.add") first; every helper here checks the role again.

export type FitListItem = {
  id: string;
  name: string;
  productCount: number; // Draft and Published
};

export type AddFitResult = { ok: true; id: string } | { ok: false; error: string };
export type RenameFitResult = { ok: true } | { ok: false; error: string };
export type DeleteFitResult = { ok: true } | { ok: false; error: string };

const NOT_FOUND = "This fit was not found.";
const NAME_TAKEN = "This fit already exists";

const nameInput = z.string().trim().min(1, "Enter a name.").max(30, "Use at most 30 characters.");

function assertFitManager(actor: SessionStaff): void {
  if (!roleAllows(actor.role, "fits.add")) throw new ForbiddenError("WRONG_ROLE", "fits.add");
}

function isUniqueViolation(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

/** All fits by name. */
export async function listFits(actor: SessionStaff): Promise<FitListItem[]> {
  assertFitManager(actor);
  const rows = await db.fit.findMany({
    select: { id: true, name: true, _count: { select: { products: true } } },
    orderBy: { nameLower: "asc" },
  });
  return rows.map((f) => ({ id: f.id, name: f.name, productCount: f._count.products }));
}

export async function addFit(actor: SessionStaff, newName: string): Promise<AddFitResult> {
  assertFitManager(actor);
  const parsed = nameInput.safeParse(newName);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const name = parsed.data;
  try {
    // The unique nameLower column refuses "slim" when "Slim" exists.
    const fit = await db.fit.create({ data: { name, nameLower: name.toLowerCase() } });
    return { ok: true, id: fit.id };
  } catch (err) {
    if (isUniqueViolation(err)) return { ok: false, error: NAME_TAKEN };
    throw err;
  }
}

/**
 * For the stock import (FR-INV-011, DEC-176), which has no staff session: the fit with this name ignoring
 * capitals, or a new one with the name as written. `created` says which, for the import report.
 */
export async function findOrCreateFit(
  newName: string,
): Promise<{ ok: true; id: string; name: string; created: boolean } | { ok: false; error: string }> {
  const parsed = nameInput.safeParse(newName);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const name = parsed.data;
  const nameLower = name.toLowerCase();
  const existing = await db.fit.findUnique({ where: { nameLower }, select: { id: true, name: true } });
  if (existing) return { ok: true, ...existing, created: false };
  try {
    const fit = await db.fit.create({ data: { name, nameLower }, select: { id: true, name: true } });
    return { ok: true, ...fit, created: true };
  } catch (err) {
    if (!isUniqueViolation(err)) throw err;
    // Made at the same moment by someone else: use theirs.
    const fit = await db.fit.findUniqueOrThrow({ where: { nameLower }, select: { id: true, name: true } });
    return { ok: true, ...fit, created: false };
  }
}

/** Renames a fit, used or not. Products keep it. */
export async function renameFit(
  actor: SessionStaff,
  fitId: string,
  newName: string,
): Promise<RenameFitResult> {
  assertFitManager(actor);
  const parsed = nameInput.safeParse(newName);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const name = parsed.data;
  try {
    const { count } = await db.fit.updateMany({
      where: { id: fitId },
      data: { name, nameLower: name.toLowerCase() },
    });
    return count === 1 ? { ok: true } : { ok: false, error: NOT_FOUND };
  } catch (err) {
    if (isUniqueViolation(err)) return { ok: false, error: NAME_TAKEN };
    throw err;
  }
}

/** Deletes an unused fit. One used by a product (Draft or Published) is refused. */
export async function deleteFit(actor: SessionStaff, fitId: string): Promise<DeleteFitResult> {
  assertFitManager(actor);
  return db.$transaction(async (tx) => {
    // The row lock makes a product being saved with this fit wait, so the count stays true.
    await tx.$executeRaw`SELECT 1 FROM "Fit" WHERE "id" = ${fitId} FOR UPDATE`;
    const fit = await tx.fit.findUnique({
      where: { id: fitId },
      select: { name: true, _count: { select: { products: true } } },
    });
    if (!fit) return { ok: false, error: NOT_FOUND } as const;
    const count = fit._count.products;
    if (count > 0)
      return {
        ok: false,
        error: `${fit.name} is used by ${count} ${count === 1 ? "product" : "products"}, so it cannot be deleted.`,
      } as const;
    await tx.fit.delete({ where: { id: fitId } });
    return { ok: true } as const;
  });
}
