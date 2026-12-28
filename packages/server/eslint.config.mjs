import { defineConfig } from "eslint/config";

import { base, last, typed } from "../../eslint.config.mjs";

const rule =
  "The server code runs on Cloudflare Workers and on today's site (ADR 0046): ";

/** The server code's lint rules: the shared ones, and nothing only one of the two servers has. */
export default defineConfig([
  ...base,
  typed(import.meta.dirname),
  {
    files: ["src/**/*.{ts,mts}"],
    rules: {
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
