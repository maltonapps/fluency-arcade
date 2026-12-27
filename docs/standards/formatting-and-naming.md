# Formatting and naming

Part of the code standards; [`docs/standards.md`](../standards.md) is the index. Section numbers (§N) are the ones PRs, specs and code comments cite.

## Formatting and naming (§8)

Tools enforce these (`pnpm format:check`, `pnpm lint`, `pnpm lint:css` in CI, and the husky pre-commit hook), so CI fails without a reviewer.

- **Prettier decides formatting; never hand-format.** Prettier with its defaults formats TS, TSX, JS, CSS, JSON and YAML (not Markdown or pack JSON). The pre-commit hook runs ESLint `--fix`, Stylelint `--fix` and Prettier on staged files; run `pnpm format` if it didn't run. Why: no diff or review is ever about spacing.
- **Imports sorted in groups**: Node built-ins, packages, `@/` paths, relative imports, then styles (shared CSS modules before the file's own). `simple-import-sort` fixes it. Why: one order to scan, no merge conflicts over import lines.
- **One way to write each thing**: `===` (`== null` is the one exception, it means null or undefined), braces on every `if`, `import type` for types, self-closing empty elements, no `{"…"}` around plain strings in JSX, no `console.log` (`console.warn`/`error` only; scripts may print). Why: consistent code reads faster and hides fewer slips.
- **Names**: components and types `PascalCase`, hooks `useX`, everything else `camelCase`, constants `UPPER_CASE` or `camelCase`. Files: components `PascalCase.tsx`, other modules `camelCase.ts`, Next.js route files as Next.js names them (`page.tsx`, `route.ts`, `[code]/`). CSS classes and keyframes are `camelCase`, because TypeScript reads them as `styles.someName`. Why: the name says what kind of thing it is, and a file is found from its import.
- **Blank lines between statements**: one before and after every `if`, loop, `switch`, `try` and multi-line block, one before every `return` (unless it opens its block), and one after a group of `const`/`let`/`var` declarations (consecutive ones stay together). `@stylistic/padding-line-between-statements` fixes it. Why: each step of a function reads as its own paragraph, and Prettier keeps blank lines but never adds them.
- **CSS property order** follows `stylelint-config-recess-order` (position, box, type, visual). Why: the same property is always in the same place in a block.
- **A class meant to override another CSS module's class on the same element is more specific than it** (`.parent .part`, not `.part`), never equal and later. Why: the order CSS files load in differs between `pnpm dev` and the production build, and `display: none` on the empty coach room of the old STUDY menu (gone since #1416) worked only in dev, leaving a 116px gap on phones (#1348).
- **Strict accessibility lint**: jsx-a11y's strict preset. A deliberate exception (focus moved at game over, a keyboard handler on a Radix or tile group) is a disable with its reason. Why: section 6, checked by a tool.
