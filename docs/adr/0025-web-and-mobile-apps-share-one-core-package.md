# Web and mobile apps share one core package

Fluency Arcade is getting native iOS and Android apps next to the web app (#420 is part 1; #508 is the first Expo app). The apps must play by the same rules on the same content, so the repo is a pnpm workspace with the rules, packs and interface text in one package both apps import:

```
apps/
  web/                 the Next.js app: src/, e2e/, scripts/, drizzle/, public/ and its configs
  mobile/              the Expo app (from #508)
packages/
  core/                @fluency-arcade/core
    src/
      config/game.ts   the game's numbers
      game/            the duel reducer, round rules and each minigame's rounds
      features/<area>/ an area's plain rules the duel needs (the Gauntlet's)
      packs/           pack content, schemas, types and the registry
      lib/             the helpers those use: matching, random, script
      i18n/en.ts       the interface text
    scripts/           the pack check and pack ids
```

The root keeps what the whole workspace shares: `pnpm-workspace.yaml`, the lockfile, Husky, Prettier, Stylelint, the ESLint base config, knip, `.github`, `docs`, `GLOSSARY.md` and `AGENTS.md`. Root scripts run a check in every workspace (`pnpm -r`) or pass a command to the one workspace that owns it (`pnpm --filter`).

**Core is plain TypeScript.** Nothing in `packages/core` imports React, Next.js, next-intl, the DOM, Node built-ins (outside its tests and scripts), server code or anything from an app. Its `eslint.config.mjs` enforces the imports and globals, and its `tsconfig.json` has no DOM types. Core's folders mirror the web app's `src/`, so a file's place says the same thing in both.

**Split, never shimmed.** A file that mixes rules with React or web-only code is split: the rules go to core, the rest stays in the app. A rule file that can't be split cleanly stays in the app; nobody writes an adapter for it. The web app's `src/game/types.ts` keeps the minigame module types (they name components), and core's `game/types.ts` has the round, outcome and `RoundRules` types the rules use.

**Source only.** Core has no build step and is not published. Its `package.json` `exports` map `@fluency-arcade/core/<path>` to `src/<path>.ts` (and pack JSON to itself), so apps import the file that defines a thing, with no barrel or re-export (ADR 0017). The web app reads it through Next.js's `transpilePackages`; Expo's Metro reads workspace TypeScript by default. Core loads a pack's words and gaps with one plain `import()` of the pack's `content.ts`, the one form Node, Next.js and Metro all take (Metro refuses `import()` with import attributes). Inside core, imports are relative with their `.ts` extension, which `node --test` needs.

**Vercel** builds the web app with its Root Directory set to `apps/web`.

**A second shared package holds the server code (2026-12-28, #1520).** `packages/server` has the database, auth, email and API routes, for `apps/api` and today's site; it imports core, and core never imports it (ADR 0046).

## Considered options

- **Turborepo on top of pnpm workspaces.** Rejected: pnpm is already the package manager, and two apps and one package don't need a task cache.
- **Several shared packages** (rules, packs, text). Rejected for now: one package is simpler, and it can be split when the mobile app needs a piece on its own.
- **A built or published core.** Rejected: both bundlers read TypeScript source from the workspace, so a build step would only add a way to run stale code.
- **Sharing only the API**, each app with its own rules. Rejected: the rules and content would drift.
