import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import jsxA11y from "eslint-plugin-jsx-a11y";

import { base, componentSizes, last, typed } from "../../eslint.config.mjs";

/** The plain files outside the server folders that the API's code uses; the rule covers them too. */
const API_SHARED = [
  "src/config/deployment.ts",
  "src/config/premium.ts",
  "src/features/challenge-rating/challengeRating.ts",
  "src/features/wordbook/itemTotals.ts",
];

/** The web app's lint rules: the shared ones, plus the Next.js, React and component rules. */
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  ...base,
  typed(import.meta.dirname),
  ...componentSizes,
  // The Next.js and React rules (docs/standards/react-and-nextjs.md section 10).
  {
    files: [
      "src/**/*.{ts,tsx,mts}",
      "scripts/**/*.{ts,mts}",
      "e2e/**/*.ts",
      "playwright*.config.ts",
    ],
    rules: {
      "standards/no-server-code-in-client": "error",
      // next/router is the Pages Router; the App Router navigates with next/navigation.
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "next/router",
              message:
                "next/router is the Pages Router (docs/standards/react-and-nextjs.md section 10): use next/navigation or Link.",
            },
          ],
        },
      ],
      // React Compiler rules (eslint-plugin-react-hooks 7), kept as errors whatever eslint-config-next defaults to.
      "react-hooks/set-state-in-effect": "error",
      "react-hooks/set-state-in-render": "error",
      "react-hooks/refs": "error",
      "react-hooks/purity": "error",
      "react-hooks/immutability": "error",
      "react-hooks/static-components": "error",
    },
  },
  // The API's code runs without Next.js (docs/standards/react-and-nextjs.md section 10).
  {
    files: [
      "src/app/api/**/*.ts",
      "src/server/**/*.ts",
      "src/features/*/server/**/*.ts",
      ...API_SHARED,
    ],
    rules: { "standards/api-without-next": ["error", API_SHARED] },
  },
  // Server components by default (docs/standards/react-and-nextjs.md section 10): no "use client" in hooks, stores or helpers.
  {
    files: [
      "src/lib/**/*.{ts,tsx}",
      "src/features/**/*.ts",
      "src/game/**/*.ts",
      "src/**/use[A-Z]*.ts",
    ],
    rules: { "standards/no-client-directive": "error" },
  },
  {
    rules: {
      "react/self-closing-comp": "error",
      "react/jsx-curly-brace-presence": [
        "error",
        { props: "never", children: "never" },
      ],
    },
  },
  // Accessibility (docs/standards/ui-and-accessibility.md section 6): jsx-a11y's strict preset on top of eslint-config-next.
  { files: ["src/**/*.tsx"], rules: jsxA11y.flatConfigs.strict.rules },
  ...last,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);
