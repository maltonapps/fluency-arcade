import { defineConfig } from "eslint/config";

import {
  base,
  last,
  NO_URL_PARSE,
  RE_EXPORTS,
  typed,
} from "../../eslint.config.mjs";

const rule =
  "Core is plain TypeScript the web app and the mobile app both run (ADR 0025): ";

const APP_CODE = [
  {
    group: [
      "react",
      "react/*",
      "react-dom",
      "react-dom/*",
      "react-native",
      "react-native/*",
      "next",
      "next/*",
      "next-intl",
      "next-intl/*",
      "@tanstack/*",
      "server-only",
      "client-only",
    ],
    message: rule + "no React, Next.js or server-only code.",
  },
  {
    group: ["@/*", "@fluency-arcade/*", "**/apps/**"],
    message: rule + "nothing from an app, and relative imports inside core.",
  },
];

const DOM_GLOBALS = [
  "window",
  "document",
  "navigator",
  "location",
  "history",
  "localStorage",
  "sessionStorage",
].map((name) => ({ name, message: rule + "no DOM." }));

/**
 * Intl services Hermes, the mobile app's engine, doesn't have: for the
 * version React Native 0.88 ships (260318099), `createIntlObject` in
 * facebook/hermes `lib/VM/JSLib/Intl.cpp` defines only `getCanonicalLocales`,
 * `Collator`, `DateTimeFormat` and `NumberFormat`.
 */
const HERMES_MISSING = [
  "Segmenter",
  "ListFormat",
  "DisplayNames",
  "RelativeTimeFormat",
  "PluralRules",
  "Locale",
  "DurationFormat",
  "supportedValuesOf",
].map((property) => ({
  object: "Intl",
  property,
  message:
    property === "Segmenter"
      ? `Core also runs in the mobile app on Hermes, which has no Intl.Segmenter: use graphemes() from src/lib/graphemes.ts, which falls back when it is missing.`
      : `Core also runs in the mobile app on Hermes, which has no Intl.${property}: write it without, or keep it in the web app.`,
}));

/** Hermes has no `Array.prototype.toSorted` either; tests and scripts run in Node and may use it. */
const NO_TO_SORTED = {
  property: "toSorted",
  message:
    "Core also runs in the mobile app on Hermes, which has no Array.prototype.toSorted: sort a copy ([...list].sort) or an array the chain just made.",
};

/** Hermes reads `narrowSymbol` as `symbol` on both platforms (its `getNameStyle` and `PlatformIntlApple.mm`), so a price reads "29,99 USD". */
const NO_NARROW_SYMBOL = {
  selector:
    "Property[key.name='currencyDisplay'] > Literal[value='narrowSymbol']",
  message:
    "Core also runs in the mobile app on Hermes, which reads narrowSymbol as symbol (29,99 USD): write the sign as planPrices does.",
};

const NODE_GLOBALS = [
  "process",
  "Buffer",
  "require",
  "__dirname",
  "__filename",
].map((name) => ({
  name,
  message: rule + "no Node globals outside tests and scripts.",
}));

/** Core's lint rules: the shared ones, plus the rules that keep web, React, Next.js, the DOM, server code and built-ins Hermes lacks out. */
export default defineConfig([
  ...base,
  typed(import.meta.dirname),
  {
    files: ["src/**/*.{ts,mts}", "scripts/**/*.mts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: APP_CODE }],
      "no-restricted-globals": ["error", ...DOM_GLOBALS],
      "no-restricted-properties": ["error", NO_URL_PARSE, ...HERMES_MISSING],
      "no-restricted-syntax": ["error", ...RE_EXPORTS, NO_NARROW_SYMBOL],
    },
  },
  {
    // Tests and scripts run in Node; the rules themselves don't.
    files: ["src/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...APP_CODE,
            {
              group: ["node:*"],
              message: rule + "no Node built-ins outside tests and scripts.",
            },
          ],
        },
      ],
      "no-restricted-globals": ["error", ...DOM_GLOBALS, ...NODE_GLOBALS],
      "no-restricted-properties": [
        "error",
        NO_URL_PARSE,
        ...HERMES_MISSING,
        NO_TO_SORTED,
      ],
    },
  },
  ...last,
]);
