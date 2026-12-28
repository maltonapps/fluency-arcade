import { defineConfig, globalIgnores } from "eslint/config";
import expo from "eslint-config-expo/flat.js";

import { base, componentSizes, last, typed } from "../../eslint.config.mjs";

/** The mobile app's lint rules: the shared ones, plus Expo's React and React Native rules. */
export default defineConfig([
  ...expo,
  ...base,
  typed(import.meta.dirname),
  ...componentSizes,
  {
    // Expo Router names its route files itself (`index.tsx`, `_layout.tsx`, `[minigame].tsx`).
    files: ["src/app/**/*.tsx"],
    rules: { "check-file/filename-naming-convention": "off" },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      // React Compiler rules (eslint-plugin-react-hooks 7), as errors.
      "react-hooks/set-state-in-effect": "error",
      "react-hooks/set-state-in-render": "error",
      "react-hooks/refs": "error",
      "react-hooks/purity": "error",
      "react-hooks/immutability": "error",
      "react-hooks/static-components": "error",
      "react/self-closing-comp": "error",
      "react/jsx-curly-brace-presence": [
        "error",
        { props: "never", children: "never" },
      ],
    },
  },
  ...last,
  globalIgnores([
    ".expo/**",
    "dist/**",
    "ios/**",
    "android/**",
    "expo-env.d.ts",
  ]),
]);
