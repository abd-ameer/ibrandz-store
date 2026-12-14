import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { authorize } from "../auth/require-role";
import type { SessionStaff } from "../auth/session";
import { createTestCategory, deleteTestCategories } from "../test/category";
import { createTestFit, deleteTestFits } from "../test/fit";
import { createTestSession, createTestStaff, deleteTestStaff, testDb, testOwner } from "../test/staff";
import { addFit, deleteFit, listFits, renameFit } from "./fits";

// FR-CAT-010 on the real Postgres.

const fits: string[] = [];
const categories: string[] = [];
const staff: string[] = [];
let actor: SessionStaff;

const signIn = async (staffId: string) => authorize(await createTestSession(staffId), "fits.add");

beforeAll(async () => {
  const { id } = await createTestStaff();
  staff.push(id);
  actor = await signIn(id);
});

afterAll(async () => {
  await deleteTestCategories(categories); // the products in them go first, then the fits
  await deleteTestFits(fits);
  await deleteTestStaff(staff);
});

const tag = () => randomBytes(4).toString("hex");

async function add(name: string, by: SessionStaff = actor) {
  const result = await addFit(by, name);
  if (result.ok) fits.push(result.id);
  return result;
}

const find = async (id: string) => (await listFits(actor)).find((f) => f.id === id);

async function addProductWith(fitId: string) {
  const category = await createTestCategory();
  categories.push(category.id);
  const t = tag();
  return testDb().product.create({
    data: {
      name: `Test product ${t}`,
      slug: `test-product-${t}`,
      categoryId: category.id,
      fitId,
      price: 1000,
    },
  });
}

describe("fits", () => {
  it('FR-CAT-010 an added fit "Oversized" is returned by listFits() straight away', async () => {
    const name = `Oversized ${tag()}`;
    const result = await add(`  ${name}  `);
    if (!result.ok) throw new Error("not added");
    expect(await find(result.id)).toEqual({ id: result.id, name, productCount: 0 });
  });

  it("FR-CAT-010 the Owner can add a fit too", async () => {
    const owner = await testOwner(); // there is only ever one Owner: delete it only if made here
    if (!owner) throw new Error("the Owner account is not Active");
    if (owner.created) staff.push(owner.id);
    expect((await add(`Relaxed ${tag()}`, await signIn(owner.id))).ok).toBe(true);
  });

  it('FR-CAT-010 adding "slim" when "Slim" exists is refused with "This fit already exists"', async () => {
    // Slim is seeded reference data: made here only if this database has no seed, and never deleted.
    await testDb().fit.upsert({
      where: { nameLower: "slim" },
      update: {},
      create: { name: "Slim", nameLower: "slim" },
    });
    for (const name of ["slim", "SLIM", " Slim "])
      expect(await add(name)).toEqual({ ok: false, error: "This fit already exists" });
  });

  it("FR-CAT-010 takes names of 1 to 30 characters", async () => {
    const thirty = `${tag()}${"a".repeat(22)}`;
    expect((await add(thirty)).ok).toBe(true);
    expect(await add(`${thirty}b`)).toEqual({ ok: false, error: "Use at most 30 characters." });
    expect(await add("   ")).toEqual({ ok: false, error: "Enter a name." });

    const fit = await createTestFit();
    fits.push(fit.id);
    expect(await renameFit(actor, fit.id, `${thirty}b`)).toEqual({
      ok: false,
      error: "Use at most 30 characters.",
    });
    expect(await renameFit(actor, fit.id, "")).toEqual({ ok: false, error: "Enter a name." });
  });

  it("FR-CAT-010 refuses renaming to another fit's name, allows a change of case", async () => {
    const one = await createTestFit();
    const two = await createTestFit();
    fits.push(one.id, two.id);
    expect(await renameFit(actor, two.id, one.name.toUpperCase())).toEqual({
      ok: false,
      error: "This fit already exists",
    });
    expect(await renameFit(actor, one.id, one.name.toUpperCase())).toEqual({ ok: true });
  });

  it("FR-CAT-010 a fit used by a product can be renamed but not deleted", async () => {
    const fit = await createTestFit();
    fits.push(fit.id);
    const product = await addProductWith(fit.id);
    const name = `Tailored ${tag()}`;

    expect(await renameFit(actor, fit.id, name)).toEqual({ ok: true });
    expect(await deleteFit(actor, fit.id)).toEqual({
      ok: false,
      error: `${name} is used by 1 product, so it cannot be deleted.`,
    });
    expect(await find(fit.id)).toEqual({ id: fit.id, name, productCount: 1 });
    const after = await testDb().product.findUniqueOrThrow({ where: { id: product.id } });
    expect(after.fitId).toBe(fit.id);
  });

  it("FR-CAT-010 an unused fit can be deleted", async () => {
    const fit = await createTestFit();
    fits.push(fit.id);
    expect(await deleteFit(actor, fit.id)).toEqual({ ok: true });
    expect(await find(fit.id)).toBeUndefined();
    expect(await deleteFit(actor, fit.id)).toEqual({ ok: false, error: "This fit was not found." });
    expect(await renameFit(actor, fit.id, `Gone ${tag()}`)).toEqual({
      ok: false,
      error: "This fit was not found.",
    });
  });
});
