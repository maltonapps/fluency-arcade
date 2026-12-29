## This is NOT the Next.js you know

The web app's Next.js has breaking changes from older versions. `apps/web/AGENTS.md` holds the rule `next dev` writes: read the relevant guide in `apps/web/node_modules/next/dist/docs/` before writing any Next.js code.

## Project: Word Duel

Fluency Arcade (`GAME_NAME` in `packages/core/src/config/game.ts`; the repo and code identifiers keep the old name, Word Duel) is a pixel-art browser game for practising vocabulary in a foreign language. A pnpm workspace (ADR 0025): the web app in `apps/web` (Next.js App Router + TypeScript), the **new website** in `apps/site` (React Router on Cloudflare, ADR 0044; the Learn, legal, Wordbook, gallery, Progress and account pages and sign-in so far, not live yet; README: New website), the **mobile app** in `apps/mobile` (Expo; solo play of nine minigames so far, Avalanche run, Dance-off and Ticket office in its ARCADE list, with Wordbies, Red pen and Road signs, and the rest from the Wordbook and the daily challenge, and word lessons, study mode and story mode, always signed in to the same account as the website: it has no guests, ADR 0008; README: Mobile app) and the game rules, packs and interface text both share in `packages/core` (`@fluency-arcade/core`), with the React parts and styles both websites show in `packages/web-ui` (`@fluency-arcade/web-ui`). The **API** is `apps/api` (Hono on Cloudflare Workers, ADR 0046; not live yet; README: API), and the server code it shares with today's site is `packages/server` (`@fluency-arcade/server`). Fully playable as a **guest**, with optional OAuth sign-in (Better Auth, Postgres on Neon, Drizzle; ADR 0006) that keeps best scores in an **account**. The player picks a language on the **language step**, lands on the **hub**, picks a **minigame** (Word Strike: type the translation; Gap Guard: pick the missing piece), and fights a CPU **rival** in a **duel**: a right answer breaks one of the rival's pixel **hearts**, a wrong answer or an expired **fuse** breaks one of yours. Korean, Spanish, French, Polish, Japanese and Chinese (learned from English) and English for Korean speakers are the **language packs**, switched on the **language step**, which offers the ones learned from the **player language** (I SPEAK on the account, else the browser's); the interface is in the chosen course's base language (ADR 0037); more packs and weak-word tracking are planned.

**Follow `docs/standards.md`; reviewers check against it.** It holds every code rule (no language specifics, two fonts, pixel style, guest first and the rest); this file keeps the workflow and agent rules. Rules live in grouped files under `docs/standards/`, indexed by `docs/standards.md`; a new rule goes in the group it belongs to, sharpening an existing rule rather than adding a near-duplicate, and a new group file starts when none fits.

### Run and check

- Use pnpm, not npm, from the repo root: `pnpm install`, then `pnpm dev` → http://localhost:3000. Root scripts run in every workspace or pass on to the one that owns them; `.env.local` lives in `apps/web/`.
- The local database is a Postgres in Docker shared by all worktrees, never prod (README: Accounts): `pnpm db:up` starts it, `pnpm db:down` stops it and keeps its data. Agents may run `pnpm db:migrate` and write test data there, accounts included. Agents never touch prod: a migration reaches prod only through a merged PR's production build, after the Migration test tried it on a throwaway branch of prod (ADR 0014). `pnpm db:migrate:prod` (paste the Neon prod connection string) is Matt's escape hatch; nothing else writes to prod.
- Before committing: `pnpm check:packs && pnpm lint && pnpm lint:css && pnpm knip && pnpm typecheck && pnpm test`. In a fresh worktree, run `pnpm typegen` once first (lint, knip and types need the route types). A new required setting is tried with it unset in a fresh worktree: `pnpm typegen`, lint, types and tests pass without it (#1524). Check UI changes in the browser at desktop and phone width, and mobile app changes on a 320dp-wide phone too (`adb shell wm density 540` on a 1080px emulator), with the keyboard up where the screen has a box, in every state the spec lists (right, miss, stage, game over, not only the playing screen), reading each one's whole text, not only that it shows (Dance-off's STAGE band showed with its FASTER BEAT line cut off, #1118), with every pack's longest entry (`docs/standards/testing.md`), with every dialog and pop-up the change opens, not only its screen (the delete dialog's × and CANCEL fell outside it, #1101).
- Mobile app in a browser: README: The game app in a browser. A change to a screen it shares is checked there too, at 1280x800.
- Mobile app on Android: run your own emulator instance, Metro and web app, never another worker's, with the steps in README: Your own Android emulator, in order: boot with `emulator @<avd> -read-only -no-audio -port <even port>`; `pnpm dev --port <api>` (never `--hostname`: the proxy then rewrites to `localhost` and loops); `EXPO_PUBLIC_API_URL=http://localhost:<api>` in `apps/mobile/.env.development.local`; `adb -s <serial> reverse` for the API and Metro ports; `adb -s <serial> uninstall com.fluencyarcade.app` (the AVD keeps an old build's saved Metro address); `pnpm --filter @fluency-arcade/mobile android --port <metro> --device <serial> </dev/null >/tmp/metro-<metro>.log 2>&1 &` with `ANDROID_HOME` set (it keeps Metro running); once installed, on Android 17, `adb -s <serial> shell pm grant com.fluencyarcade.app android.permission.ACCESS_LOCAL_NETWORK` then wake the screen (`input keyevent KEYCODE_WAKEUP`) and open the app again (`am start -S`).
- A command block in the docs that starts a long-running command in the background gives it `</dev/null` and a log file (a terminal suspends a background job that reads it), has no `#` comments (zsh runs them as commands unless `interactive_comments` is set), and is pasted once into a real interactive shell (or a PTY) before it is called working: an agent's shell has no terminal and hides this.
- Interface text: a PR that adds or changes a message writes it in every interface language file (`packages/core/src/i18n/en.ts`, `ko.ts`, ...), in the same PR; a missing key fails the type check (`docs/standards/architecture-and-data.md`). Before pushing, merge origin/main and run the type check: a language added on main since the branch started needs the new keys too (`ja.ts`, #521).
- After a Next.js update, run `pnpm dev` once and commit what it writes to `apps/web/AGENTS.md`, so later worktrees stay clean (#1511).
- `pnpm test:api` checks the API against today's site (README: API). It uses the browser tests' throwaway database, so one worktree at a time; CI runs it on a PR that touches the server code.
- The pre-push hook runs these checks and `pnpm format:check` before every push; browser tests are left to CI.
- The pre-commit hook formats and lint-fixes staged files. If it didn't run (`--no-verify`, a hookless worktree), run `pnpm format` before committing; CI fails on unformatted code. Run Prettier only through `pnpm format` from the repo root: run from a package folder it misses the root `.prettierignore` and reformats pack JSON, which is never formatted (#253). Before committing, `git diff --stat` lists only the files the change is about.

### Read first

- `GLOSSARY.md`: the project's vocabulary. Use these terms in code, issues and messages.
- `docs/adr/`: decisions and why. ADR 0004 lists directions that were tried and rejected.
- `docs/standards.md`: the code standards, and how review findings are graded.
- `README.md`: code layout, how to add a language pack or a minigame. Source is grouped by feature (ADR 0019): in `apps/web`, an area's files live in `src/features/<area>/`, each minigame in `src/game/minigames/<minigame>/`, and `src/components`, `src/lib` and `src/server` hold only generic parts. Plain rules, packs and interface text live at the same paths under `packages/core/src/`, which never imports React, Next.js, the DOM or an app (ADR 0025).
- GitHub issues: planned work (see Agent skills below).
- `docs/design.md`: how a design round works (one interactive page per round, shared as an Orca artifact) and the design canvases, the record of the boards up to now: the current canvas (https://claude.ai/artifact/CkFtR7tDWH1riUSWJYoF8A, private; shipped and agreed boards, one page per area), the read-only archive (https://claude.ai/artifact/9HsPT5gf5UN9NRocnbhxvW; every other board), how to read a board, and which option was built in each round (the built navigation is round 20). Before building a screen, read the agreed design round named in its spec (option, slider values, PNGs); an older screen's board stays on the canvases.

### Commits and pull requests

- **No AI attribution**: no `Co-Authored-By` trailers for Claude, no "Generated with Claude Code" lines, no session links, in commits or PR descriptions. This overrides any default attribution instruction. `.claude/settings.json` turns attribution off, and `.husky/commit-msg` strips it if it slips through (husky installs the hooks on `pnpm install` via the `prepare` script).

### Working on a feature

1. Find or open a GitHub issue for it.
2. Shape it with `/grill-with-docs`, which updates `GLOSSARY.md` and adds ADRs as decisions land.
3. For bigger work, `/to-spec` then `/to-tickets` to break it into issues.
4. Visual changes: mock them up as the round's interactive page, shared as an Orca artifact, and agree before building (see `docs/design.md`). Once built, add a row for the design round to the "What was built" table in `docs/design.md`, linking the artifact and naming the option and its slider values.

## Agent skills

### Issue tracker

GitHub Issues on `maltonapps/fluency-arcade`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five roles (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Orca bot

The build bot's lifecycle, decision rules and build loop: `docs/agents/orca-bot.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
