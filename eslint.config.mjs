import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "node_modules/**",
    "next-env.d.ts",
    "src/generated/**",
    "playwright-report/**",
    "test-results/**",
  ]),
  {
    rules: {
      // Images are plain <img> by design (static GitHub Pages export); see docs/DESIGN_SYSTEM.md
      "@next/next/no-img-element": "off",
    },
  },
]);
