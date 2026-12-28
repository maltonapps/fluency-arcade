import { defineConfig, globalIgnores } from "eslint/config";

import { base, last, typed } from "../../eslint.config.mjs";

/** The API's lint rules: the shared ones. */
export default defineConfig([
  ...base,
  typed(import.meta.dirname),
  ...last,
  globalIgnores([".wrangler/**", "dist/**", "worker-configuration.d.ts"]),
]);
