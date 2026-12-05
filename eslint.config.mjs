import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

// One lint config for the whole app.
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier, // formatting is Prettier's job; turn off clashing ESLint rules
  {
    rules: {
      // allow `_name` for deliberately unused values
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
  {
    // Only src/core talks to the database. Pages, routes and components call its helpers (DEC-161).
    files: ["**/*.{ts,tsx,mts,mjs}"],
    ignores: ["src/core/**", "prisma/**", "prisma.config.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@prisma/*", "prisma", "prisma/*", "**/generated/prisma/**", "@/core/generated/*"],
              message: "Only src/core may use Prisma. Call the helpers in @/core.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "**/out/**",
    "**/build/**",
    "**/next-env.d.ts",
    "src/core/generated/**",
    "playwright-report/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
