import { defineConfig } from "eslint/config";

import { base, last, RE_EXPORTS, typed } from "../../eslint.config.mjs";

const rule =
  "The server code runs on Cloudflare Workers and on today's site (ADR 0046): ";

/** The same modules as `no-restricted-imports` below, for `import("…")`, which that rule doesn't look at. */
const DYNAMIC_IMPORT = {
  selector:
    "ImportExpression[source.value=/^(next|next-intl|@sentry|server-only|hono|@fluency-arcade\\u002Fserver|@)(\\u002F|$)|^cloudflare:|\\u002Fapps\\u002F/]",
  message:
    rule +
    "no Next.js, Sentry, Hono or Workers module, and nothing from an app.",
};

/** The server code's lint rules: the shared ones, and nothing only one of the two servers has. */
export default defineConfig([
  ...base,
  typed(import.meta.dirname),
  {
    files: ["src/**/*.{ts,mts}"],
    rules: {
      "no-restricted-syntax": ["error", ...RE_EXPORTS, DYNAMIC_IMPORT],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "next",
                "next/*",
                "next-intl",
                "next-intl/*",
                "@sentry/*",
                "server-only",
              ],
              message:
                rule +
                "no Next.js or Sentry package; take the request or the value as an argument, and keep the Next.js part in the page's own file.",
            },
            {
              group: ["hono", "hono/*", "cloudflare:*"],
              message:
                rule + "no Hono or Workers module; it belongs in apps/api.",
            },
            {
              group: ["@/*", "@fluency-arcade/server/*", "**/apps/**"],
              message:
                rule + "nothing from an app, and relative imports inside it.",
            },
          ],
        },
      ],
    },
  },
  ...last,
]);
