/**
 * The lint rules every workspace shares (docs/standards.md). Each workspace's own
 * `eslint.config.mjs` builds on `base`, `typed` and `last`, with globs relative to
 * its own folder; this file's default export lints the few files at the repo root.
 */
import fs from "node:fs";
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

/** The file a local import names (`@/…` or relative); null for a package. ESLint runs in the workspace's folder, so `src/` is the workspace's. */
function importedFile(context, source) {
  const target = source.startsWith("@/")
    ? path.join(context.cwd, "src", source.slice(2))
    : source.startsWith(".")
      ? path.resolve(path.dirname(context.filename), source)
      : null;

  return (
    target &&
    [target, `${target}.ts`, `${target}.tsx`].find((file) =>
      fs.statSync(file, { throwIfNoEntry: false })?.isFile(),
    )
  );
}

const inServerFolder = (file) => file.includes(`${path.sep}server${path.sep}`);

/** A server action's file, which a client file may import. */
const ACTIONS = /^"use server";/;
/** A page's own server code: an action, or a read with a cached copy, marked `server-only`. */
const PAGE_CODE = /^(?:"use server"|import "server-only");/m;

// Server code reads the database; a client file gets its data as props, and calls only server actions.
// A plain `.ts` helper outside the server folders counts as client code, as a client file may import it.
// A component with no directive becomes client code the same way, so one that imports server code not
// itself marked `server-only` carries the mark, and the build refuses it in a client file.
// A type-only import is erased at build time, so it is allowed.
const noServerCodeInClient = {
  meta: { type: "problem", schema: [] },
  create: (context) => {
    const { filename, sourceCode } = context;
    const src = path.join(context.cwd, "src") + path.sep;
    const client = isClientFile(sourceCode);

    if (
      !client &&
      (!filename.startsWith(src) ||
        !/\.tsx?$/.test(filename) ||
        filename.startsWith(path.join(src, "app") + path.sep) ||
        inServerFolder(filename) ||
        PAGE_CODE.test(sourceCode.getText()))
    ) {
      return {};
    }

    const component = !client && filename.endsWith(".tsx");
    const allowed = component ? PAGE_CODE : ACTIONS;

    const check = (node) => {
      const source = node.source.value;
      const file =
        typeof source === "string" ? importedFile(context, source) : null;
      const typeOnly =
        node.importKind === "type" ||
        (node.specifiers?.length > 0 &&
          node.specifiers.every((spec) => spec.importKind === "type"));

      if (
        file &&
        inServerFolder(file) &&
        !typeOnly &&
        !allowed.test(fs.readFileSync(file, "utf8"))
      ) {
        context.report({
          node,
          message: component
            ? 'A component that imports server code also imports "server-only" (docs/standards/react-and-nextjs.md section 3), so the build keeps it out of client files.'
            : 'A "use client" file or a helper imports nothing from a server/ folder but server actions (docs/standards/react-and-nextjs.md section 10): read it in a server component and pass the result as props.',
        });
      }
    };

    return { ImportDeclaration: check, ImportExpression: check };
  },
};

// The API's code runs without Next.js underneath it (docs/standards/react-and-nextjs.md section 10): the
// routes, and everything in a `server/` folder that isn't a page's own. It imports only more of the
// same, so nothing a route reaches can bring Next.js in. `shared` names the few files it uses from elsewhere.
const NEXT_PACKAGES = /^(?:next|next-intl|@sentry\/nextjs|server-only)(?:\/|$)/;
const apiWithoutNext = {
  meta: {
    type: "problem",
    schema: [{ type: "array", items: { type: "string" } }],
  },
  create: (context) => {
    const src = path.join(context.cwd, "src") + path.sep;
    const isRoute = (file) =>
      file.startsWith(path.join(src, "app", "api") + path.sep);
    const shared = context.options[0].map((f) => path.join(context.cwd, f));

    if (
      !isRoute(context.filename) &&
      PAGE_CODE.test(context.sourceCode.getText())
    ) {
      return {};
    }

    const check = (node) => {
      const source = node.source?.value;

      if (typeof source !== "string") {
        return;
      }

      const file = importedFile(context, source);

      if (NEXT_PACKAGES.test(source)) {
        context.report({
          node,
          message:
            "The API's code runs without Next.js (docs/standards/react-and-nextjs.md section 10): take the request or the value as an argument, and keep the Next.js part in the page's own file.",
        });
      } else if (
        file &&
        !shared.includes(file) &&
        (!inServerFolder(file) || PAGE_CODE.test(fs.readFileSync(file, "utf8")))
      ) {
        context.report({
          node,
          message:
            "The API's code imports only the API's code (docs/standards/react-and-nextjs.md section 10), never a page's own file; a plain file outside the server folders is added to API_SHARED in apps/web/eslint.config.mjs.",
        });
      }
    };

    return { ImportDeclaration: check, ImportExpression: check };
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
          "no-server-code-in-client": noServerCodeInClient,
          "api-without-next": apiWithoutNext,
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
            // The shared parts sort with the site's own code, not with npm packages: Next.js splits CSS by import order (#1548).
            ["^@fluency-arcade/web-ui/"],
            ["^\\."],
            ["^@?\\w.*\\.css$"],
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
