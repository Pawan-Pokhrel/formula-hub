import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
  // The build does not catch a name that is used but never defined; it only fails in the browser.
  { rules: { "no-undef": "error" } },
  // next/link downloads every page a visible link leads to. Ours waits for the pointer or focus.
  {
    files: ["src/**/*.js"],
    ignores: ["src/components/common/IntentLink.js"],
    rules: {
      "no-restricted-imports": ["error", { name: "next/link", message: "Use @/components/common/IntentLink." }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
