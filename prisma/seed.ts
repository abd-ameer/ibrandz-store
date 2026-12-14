// Reference data and the Owner account. Safe to run more than once.
// FR-ADM-004: the one Owner from SEED_OWNER_EMAIL / SEED_OWNER_NAME, created Invited; the invite email
// (Mailpit locally) sets the password. Runs with `--conditions=react-server` (prisma.config.ts) so it can
// use the core helpers, which import `server-only`.
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/core/generated/prisma/client";

config({ path: fileURLToPath(new URL("../.env.local", import.meta.url)), quiet: true });
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

// FR-CAT-019
const TOPS = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"];
const WAIST = Array.from({ length: 11 }, (_, i) => String(28 + i));

// FR-CHK-008 placeholder fees (DEC-152). NOT real prices: replace before go-live (OQ-002).
const FEES = [
  { name: "Colombo", fee: 350, districts: ["Colombo"] },
  { name: "Western Province", fee: 400, districts: ["Gampaha", "Kalutara"] },
  {
    name: "Rest of the island",
    fee: 450,
    districts: [
      "Ampara",
      "Anuradhapura",
      "Badulla",
      "Batticaloa",
      "Galle",
      "Hambantota",
      "Jaffna",
      "Kandy",
      "Kegalle",
      "Kilinochchi",
      "Kurunegala",
      "Mannar",
      "Matale",
      "Matara",
      "Monaragala",
      "Mullaitivu",
      "Nuwara Eliya",
      "Polonnaruwa",
      "Puttalam",
      "Ratnapura",
      "Trincomalee",
      "Vavuniya",
    ],
  },
];

async function main() {
  // FR-CAT-017: options are data
  const size = await db.optionType.upsert({
    where: { key: "size" },
    update: {},
    create: { key: "size", name: "Size", position: 1 },
  });
  await db.optionType.upsert({
    where: { key: "colour" },
    update: {},
    create: { key: "colour", name: "Colour", hasPhotos: true, hasSwatch: true, position: 0 },
  });

  for (const [name, labels] of [
    ["Tops", TOPS],
    ["Waist", WAIST],
  ] as const) {
    const preset = await db.optionPreset.upsert({
      where: { name },
      update: {},
      create: { name, optionTypeId: size.id },
    });
    for (const [position, label] of labels.entries()) {
      await db.optionPresetValue.upsert({
        where: { presetId_label: { presetId: preset.id, label } },
        update: { position },
        create: { presetId: preset.id, label, code: label, position },
      });
    }
  }

  // FR-CAT-010: Slim and Regular confirmed
  for (const name of ["Slim", "Regular"]) {
    await db.fit.upsert({
      where: { nameLower: name.toLowerCase() },
      update: {},
      create: { name, nameLower: name.toLowerCase() },
    });
  }

  for (const [position, c] of FEES.entries()) {
    const cat = await db.deliveryFeeCategory.upsert({
      where: { name: c.name },
      update: {},
      create: { name: c.name, fee: c.fee, position },
    });
    for (const d of c.districts) {
      await db.district.upsert({
        where: { name: d },
        update: {},
        create: { name: d, feeCategoryId: cat.id },
      });
    }
  }

  // FR-ADM-007: low-stock threshold starts at 3
  await db.storeSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });

  console.log("Seed done: option types, size lists, fits, delivery fees (placeholders), settings.");
  await seedOwnerAccount();
}

async function seedOwnerAccount() {
  const email = process.env.SEED_OWNER_EMAIL?.trim();
  const name = process.env.SEED_OWNER_NAME?.trim();
  if (!email || !name) {
    console.log("Owner: skipped (set SEED_OWNER_EMAIL and SEED_OWNER_NAME in .env.local).");
    return;
  }
  // Imported here, after .env.local is loaded: the core db client reads the environment when it loads.
  const { seedOwner } = await import("../src/core/auth/staff");
  const core = await import("../src/core/db");
  try {
    const { result, ownerEmail } = await seedOwner({ email, name });
    const said = {
      created: `created ${ownerEmail} as Invited; the invite email has been sent (Mailpit: http://localhost:8025).`,
      reinvited: `${ownerEmail} has not set a password and the last link had run out; a new invite has been sent.`,
      unchanged:
        ownerEmail.toLowerCase() === email.toLowerCase()
          ? `${ownerEmail} already exists; nothing changed.`
          : `an Owner already exists (${ownerEmail}); no second Owner was created.`,
    };
    console.log(`Owner: ${said[result]}`);
  } finally {
    await core.db.$disconnect();
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
