// Vitest setup: read .env.local like Next and Prisma do. In CI the variables come from the environment.
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

config({ path: fileURLToPath(new URL("../../../.env.local", import.meta.url)), quiet: true });
