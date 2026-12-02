import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

// One lint config for every workspace, run from the repo root.
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier, // formatting is Prettier's job; turn off clashing ESLint rules
  {
    settings: { next: { rootDir: ["apps/shop/", "apps/admin/"] } },
    rules: {
      // allow `_name` for deliberately unused values
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
  {
    // Apps never touch the database or stock directly: business logic lives in @ibrandz/core.
    files: ["apps/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@prisma/*", "**/generated/prisma/**", "@ibrandz/core/generated/*"],
              message: "Apps must not use Prisma directly. Call the helpers in @ibrandz/core.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([
    "**/.next/**",
    "**/out/**",
    "**/build/**",
    "**/next-env.d.ts",
    "packages/core/src/generated/**",
    "playwright-report/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
