/**
 * The lint rules every workspace shares (docs/standards.md). Each workspace's own
 * `eslint.config.mjs` builds on `base`, `typed` and `last`, with globs relative to
 * its own folder; this file's default export lints the few files at the repo root.
 */
import path from "node:path";

import eslintComments from "@eslint-community/eslint-plugin-eslint-comments/configs";
import stylistic from "@stylistic/eslint-plugin";
import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-config-prettier/flat";
import checkFile from "eslint-plugin-check-file";
import promise from "eslint-plugin-promise";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import tseslint from "typescript-eslint";

// The size and structure rules are docs/standards/code-structure.md section 5, "Size, state and structure" (ADR 0017).
const reExportRule =
  "No re-exports (docs/standards/code-structure.md section 5): import from the file that defines the thing, and rename it there if it needs another name.";

/** The two re-exports a selector can see; a workspace that adds to `no-restricted-syntax` starts from these. */
export const RE_EXPORTS = [
  { selector: "ExportAllDeclaration", message: reExportRule },
  { selector: "ExportNamedDeclaration[source]", message: reExportRule },
];

/** Safari has it from 18 and Chrome from 126; Next.js supports Safari 16.4 and Chrome 111, and doesn't add it. */
export const NO_URL_PARSE = {
  object: "URL",
  property: "parse",
  message:
    "Browsers we support lack URL.parse (docs/standards/correctness-and-types.md section 1): use new URL in a try, or URL.canParse first.",
};

// `export { a as b }` renames at the export, and `import { a } …; export { a };` passes an import on.
// ESLint selectors can't compare two names or see where a name comes from, so this one check is code.
const noReExport = {
  meta: { type: "problem", schema: [] },
  create: (context) => ({
    ExportSpecifier(node) {
      if (node.parent.source) {
        return;
      } // `export { a } from` is caught by no-restricted-syntax.

      const renamed = node.local.name !== node.exported.name;
      const variable = context.sourceCode
        .getScope(node)
        .set.get(node.local.name);
      const imported = variable?.defs[0]?.type === "ImportBinding";

      if (renamed || imported) {
        context.report({ node, message: reExportRule });
      }
    },
  }),
};

// The Next.js and React rules are docs/standards/react-and-nextjs.md section 10.
const isClientFile = (sourceCode) =>
  sourceCode.ast.body.some((node) => node.directive === "use client");

// Hooks, stores and helpers become client code when a client file imports them; the directive
// belongs on the component that starts the client subtree.
const noClientDirective = {
  meta: { type: "problem", schema: [] },
  create: (context) => ({
    Program(program) {
      for (const node of program.body) {
        if (node.directive === "use client") {
          context.report({
            node,
            message:
              'No "use client" in hooks, stores or helpers (docs/standards/react-and-nextjs.md section 10): only the component that starts the client subtree is marked.',
          });
        }
      }
    },
  }),
};

// A `server/data/` folder anywhere under `src/` (`src/server/data/`, `src/features/<area>/server/data/`)
// reads the database on the server; a client file gets its data as props.
// A type-only import is erased at build time, so it is allowed.
const SERVER_DATA = `${path.sep}server${path.sep}data${path.sep}`;
const noServerDataInClient = {
  meta: { type: "problem", schema: [] },
  create: (context) => {
    if (!isClientFile(context.sourceCode)) {
      return {};
    }

    // ESLint runs in the workspace's folder, so this is the workspace's `src/`.
    const src = path.join(context.cwd, "src");

    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        const target = source.startsWith("@/")
          ? path.join(src, source.slice(2))
          : source.startsWith(".")
            ? path.resolve(path.dirname(context.filename), source)
            : null;
        const typeOnly =
          node.importKind === "type" ||
          (node.specifiers.length > 0 &&
            node.specifiers.every((spec) => spec.importKind === "type"));

        if (
          target?.startsWith(src + path.sep) &&
          target.includes(SERVER_DATA) &&
          !typeOnly
        ) {
          context.report({
            node,
            message:
              'A "use client" file never imports a server/data/ folder (docs/standards/react-and-nextjs.md section 10): read it in a server component and pass the result as props.',
          });
        }
      },
    };
  },
};

// Statements that get a blank line before and after them.
const BLOCKS = [
  "if",
  "for",
  "while",
  "do",
  "switch",
  "try",
  "multiline-block-like",
];

// The TypeScript files the typed rules read.
const TYPED = [
  "src/**/*.{ts,tsx,mts}",
  "scripts/**/*.{ts,mts}",
  "e2e/**/*.ts",
  "playwright*.config.ts",
];

/** The typed rules' parser settings for the workspace in `dirname`, which holds its tsconfig.json. */
export const typed = (dirname) => ({
  files: TYPED,
  languageOptions: {
    parserOptions: { projectService: true, tsconfigRootDir: dirname },
  },
});

/** The shared rules; a workspace puts its own after them. */
export const base = [
  // Strict, type-aware TypeScript rules (docs/standards/correctness-and-types.md section 2, ADR 0017).
  ...tseslint.configs.strictTypeChecked.map((config) => ({
    ...config,
    files: TYPED,
  })),
  {
    files: TYPED,
    rules: {
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-expect-error": "allow-with-description" },
      ],
      // node:test runs and awaits its own test() and describe() calls; nothing is left floating.
      "@typescript-eslint/no-floating-promises": [
        "error",
        {
          allowForKnownSafeCalls: [
            {
              from: "package",
              package: "node:test",
              name: ["test", "describe", "it", "suite"],
            },
          ],
        },
      ],
      // `onClick={() => setOpen(true)}` returns nothing anyone reads.
      "@typescript-eslint/no-confusing-void-expression": [
        "error",
        { ignoreArrowShorthand: true },
      ],
      // A number in a template string is always readable text.
      "@typescript-eslint/restrict-template-expressions": [
        "error",
        { allowNumber: true },
      ],
    },
  },
  // async/await with try / catch / finally, never .then(), .catch() or .finally() (docs/standards/correctness-and-types.md section 1).
  {
    files: TYPED,
    plugins: { promise },
    rules: { "promise/prefer-await-to-then": ["error", { strict: true }] },
  },
  // Every disable names its rule and says why, and a disable that no longer does anything fails.
  eslintComments.recommended,
  {
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: { "@eslint-community/eslint-comments/require-description": "error" },
  },
  {
    files: ["src/**/*.ts"],
    rules: {
      "max-lines": [
        "error",
        { max: 300, skipBlankLines: true, skipComments: true },
      ],
    },
  },
  {
    files: TYPED,
    plugins: {
      standards: {
        rules: {
          "no-re-export": noReExport,
          "no-client-directive": noClientDirective,
          "no-server-data-in-client": noServerDataInClient,
        },
      },
    },
    rules: {
      "no-restricted-syntax": ["error", ...RE_EXPORTS],
      "no-restricted-properties": ["error", NO_URL_PARSE],
      "standards/no-re-export": "error",
    },
  },
  {
    // Data files: long by nature, exempt from the size limit (docs/standards/code-structure.md section 5).
    files: [
      // Each interface language's text set (src/i18n/en.ts, ...).
      "src/i18n/??.ts",
      "src/server/schema.ts",
      "src/packs/schema.ts",
    ],
    rules: { "max-lines": "off" },
  },
  // Consistency (docs/standards/formatting-and-naming.md section 8): one way to write each thing.
  {
    plugins: { "simple-import-sort": simpleImportSort },
    rules: {
      // `x == null` stays: it is the one check for both null and undefined.
      eqeqeq: ["error", "always", { null: "ignore" }],
      "no-console": ["error", { allow: ["warn", "error"] }],
      "prefer-const": "error",
      "object-shorthand": "error",
      // Node built-ins, packages, `@/` paths, relative imports, then styles: shared ones before the
      // file's own, so the file's own rules still come later in the cascade.
      "simple-import-sort/imports": [
        "error",
        {
          groups: [
            ["^node:"],
            ["^@?\\w"],
            ["^@/"],
            ["^\\."],
            ["^@/.*\\.css$"],
            ["^\\..*\\.css$"],
          ],
        },
      ],
      "simple-import-sort/exports": "error",
    },
  },
  {
    files: TYPED,
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      // Components and types PascalCase, everything else camelCase, constants may be UPPER_CASE.
      // Hooks are camelCase `useX`, which react-hooks/rules-of-hooks already requires.
      "@typescript-eslint/naming-convention": [
        "error",
        {
          selector: "default",
          format: ["camelCase"],
          leadingUnderscore: "allow",
        },
        {
          selector: "variable",
          format: ["camelCase", "UPPER_CASE", "PascalCase"],
        },
        { selector: "function", format: ["camelCase", "PascalCase"] },
        {
          selector: "parameter",
          format: ["camelCase", "PascalCase"],
          leadingUnderscore: "allow",
        },
        { selector: "typeLike", format: ["PascalCase"] },
        { selector: "enumMember", format: ["PascalCase", "UPPER_CASE"] },
        // Keys are often data: pack JSON fields, HTTP headers, aria-* props, CSS class names.
        { selector: "property", format: null },
        { selector: "method", format: ["camelCase", "PascalCase"] },
        // A quoted key is data too, such as a minigame id (`"word-strike": …`).
        { selector: "method", modifiers: ["requiresQuotes"], format: null },
        { selector: "import", format: null },
        { selector: "variable", modifiers: ["destructured"], format: null },
      ],
    },
  },
  {
    // Command-line scripts print their progress.
    files: ["scripts/**/*.{ts,mts}"],
    rules: { "no-console": "off" },
  },
  // File names (docs/standards/formatting-and-naming.md section 8): components PascalCase.tsx, other modules camelCase.ts,
  // Next.js route files as Next.js names them.
  {
    files: TYPED,
    plugins: { "check-file": checkFile },
    rules: {
      "check-file/filename-naming-convention": [
        "error",
        {
          "src/app/**/*.{ts,tsx}":
            "+(page|layout|route|loading|error|global-error|not-found|template|default|manifest|robots|sitemap|icon|apple-icon|opengraph-image|twitter-image)",
          "src/!(app)/**/*.tsx": "PASCAL_CASE",
          "src/!(app)/**/*.{ts,mts}": "CAMEL_CASE",
          "scripts/**/*.{ts,mts}": "CAMEL_CASE",
        },
        { ignoreMiddleExtensions: true },
      ],
    },
  },
];

/** The size limits of an app's components (docs/standards/code-structure.md section 5), for the web and the mobile app. */
export const componentSizes = [
  {
    files: [
      "src/components/**/*.tsx",
      "src/features/**/*.tsx",
      "src/app/**/*.tsx",
    ],
    rules: {
      "max-lines": [
        "error",
        { max: 200, skipBlankLines: true, skipComments: true },
      ],
    },
  },
  {
    files: ["src/**/*.tsx"],
    rules: {
      "max-lines-per-function": [
        "error",
        { max: 80, skipBlankLines: true, skipComments: true, IIFEs: true },
      ],
    },
  },
];

/** After a workspace's own rules, so none of them turns a style rule back on. */
export const last = [
  // Turns off every ESLint style rule Prettier owns.
  prettier,
  // eslint-config-prettier turns curly off, but "all" never conflicts with Prettier (its docs say so).
  { rules: { curly: ["error", "all"] } },
  // Blank lines between statements (docs/standards/formatting-and-naming.md section 8): Prettier keeps them but never adds them.
  {
    plugins: { "@stylistic": stylistic },
    rules: {
      "@stylistic/padding-line-between-statements": [
        "error",
        // Around every if, loop, switch, try and multi-line block.
        { blankLine: "always", prev: "*", next: BLOCKS },
        { blankLine: "always", prev: BLOCKS, next: "*" },
        // Before every return; the rule skips a return that opens its block.
        { blankLine: "always", prev: "*", next: "return" },
        // After a group of declarations; consecutive declarations stay together.
        { blankLine: "always", prev: ["const", "let", "var"], next: "*" },
        {
          blankLine: "any",
          prev: ["const", "let", "var"],
          next: ["const", "let", "var"],
        },
      ],
    },
  },
];

export default defineConfig([
  ...base,
  ...last,
  // Each workspace lints itself (`pnpm -r lint`).
  globalIgnores(["apps/**", "packages/**"]),
]);
