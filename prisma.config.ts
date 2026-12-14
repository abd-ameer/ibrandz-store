// Prisma 7 config. Reads .env.local; in CI the variables come from the environment.
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: fileURLToPath(new URL("./.env.local", import.meta.url)), quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx --conditions=react-server prisma/seed.ts", // react-server: the seed uses core helpers (FR-ADM-004)
  },
  datasource: {
    url: process.env["DATABASE_URL"],
  },
});
