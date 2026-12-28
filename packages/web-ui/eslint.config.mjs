import { defineConfig } from "eslint/config";
import jsxA11y from "eslint-plugin-jsx-a11y";

import { base, componentSizes, last, typed } from "../../eslint.config.mjs";

const rule = "Both websites show web-ui (ADR 0044): ";

/** web-ui's lint rules: the shared ones and the component rules, and nothing only one website has. */
export default defineConfig([
  ...base,
  typed(import.meta.dirname),
  ...componentSizes,
  { files: ["src/**/*.tsx"], ...jsxA11y.flatConfigs.strict },
  {
    files: ["src/**/*.{ts,tsx,mts}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["next", "next/*", "next-intl", "next-intl/*"],
              message: rule + "no Next.js; a site passes its own parts in.",
            },
            {
              group: ["react-router", "react-router/*", "cloudflare:*"],
              message:
                rule + "no React Router; a site passes its own parts in.",
            },
            {
              group: ["@/*", "@fluency-arcade/web-ui/*", "**/apps/**"],
              message:
                rule + "nothing from an app, and relative imports inside it.",
            },
            {
              regex: String.raw`^\.{1,2}/(?!.*\.\w+$)`,
              message: rule + "name the file with its extension.",
            },
          ],
        },
      ],
    },
  },
  ...last,
]);
