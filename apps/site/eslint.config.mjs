import { defineConfig, globalIgnores } from "eslint/config";
import jsxA11y from "eslint-plugin-jsx-a11y";

import { base, componentSizes, last, typed } from "../../eslint.config.mjs";

/** The new website's lint rules: the shared ones, plus the component rules. */
export default defineConfig([
  ...base,
  typed(import.meta.dirname),
  ...componentSizes,
  { files: ["src/**/*.tsx"], ...jsxA11y.flatConfigs.strict },
  {
    // React Router names these files itself, and a route after its address.
    files: ["src/root.tsx", "src/entry.server.tsx", "src/routes/**/*.tsx"],
    rules: { "check-file/filename-naming-convention": "off" },
  },
  ...last,
  globalIgnores([
    "build/**",
    ".react-router/**",
    ".wrangler/**",
    "worker-configuration.d.ts",
  ]),
]);
