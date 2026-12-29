<p align="center">
  <a href="https://www.fluencyarcade.com">
    <img src="apps/web/public/brand/logo-card.png" alt="Fluency Arcade" width="460">
  </a>
</p>

<p align="center">
  <strong>Pixel-art arcade games for practising vocabulary in a new language.</strong>
</p>

<p align="center">
  <a href="https://www.fluencyarcade.com"><strong>Play at fluencyarcade.com</strong></a>
</p>

## What it is

Fluency Arcade turns vocabulary practice into short arcade runs. You pick a language, then play against the clock: a right answer keeps you going, a miss breaks one of your pixel hearts.

- **Arcade games:** Wordbies, Avalanche run (typing), Dance-off (listening), Ticket office (numbers, times and prices), Letter soup (a word search; web only), Red pen (tap the wrong word in a sentence) and Road signs (read a word before its sign is gone).
- **Practice games:** Word Strike, Gap Guard, Multiple choice, Sentence building and Matching pairs, played from the Wordbook, study mode, story mode and the daily challenge.
- **Languages:** Korean, Spanish, French, Polish, Japanese, Chinese and German, learned from English.
- **Learning that sticks:** the Wordbook tracks every word you meet, and spaced repetition brings back the ones you are about to forget.
- **Guest first:** everything plays without an account. Signing in keeps your progress across devices.
- **Web and mobile:** the web app is live; the iPhone and Android app shares the same rules, packs and account, and isn't in the stores yet.

**Built with** TypeScript, Next.js (App Router), React, Expo, Better Auth, Drizzle and Postgres on Neon, in a pnpm workspace.

## Repository

| Path | What lives there |
| --- | --- |
| [`apps/web`](apps/web) | The web app (Next.js), deployed on Vercel |
| [`apps/site`](apps/site) | The new website (React Router on Cloudflare), with the Learn pages; built and tested, not live yet |
| [`apps/mobile`](apps/mobile) | The iPhone and Android app (Expo) |
| [`apps/api`](apps/api) | The API (Hono on Cloudflare Workers); built and tested, not live yet |
| [`packages/server`](packages/server) | `@fluency-arcade/server`: the database, sign-in, emails and API routes the API and today's site share |
| [`packages/core`](packages/core) | `@fluency-arcade/core`: the game rules, language packs and interface text both apps share |
| [`packages/web-ui`](packages/web-ui) | `@fluency-arcade/web-ui`: the React parts and styles both websites show |
| [`docs`](docs) | Standards, decisions (ADRs) and the design record |

## Getting started

Needs Node (the version in [`.nvmrc`](.nvmrc)) and pnpm. Run everything from the repo root.

```bash
pnpm install   # dependencies, plus the git hooks
pnpm dev       # the web app at http://localhost:3000
```

Without `apps/web/.env.local` the game runs guest-only. To work on sign-in, see [Accounts](#accounts); for the phone app, see [Mobile app](#mobile-app).

Before committing, run the same checks CI runs:

```bash
pnpm check:packs && pnpm lint && pnpm lint:css && pnpm knip && pnpm typecheck && pnpm test
pnpm test:e2e   # browser tests (needs Docker)
```

## Documentation

| Read | For |
| --- | --- |
| [`AGENTS.md`](AGENTS.md) | How work is done here: running, checking, commits and pull requests |
| [`GLOSSARY.md`](GLOSSARY.md) | The project's vocabulary |
| [`docs/standards.md`](docs/standards.md) | Code standards, grouped in [`docs/standards/`](docs/standards) |
| [`docs/adr/`](docs/adr) | Architecture decisions and why they were made |
| [`docs/design.md`](docs/design.md) | How design rounds work and what was built |
| [Developer reference](#developer-reference) | Code layout, pack content, adding a pack or a minigame, accounts, the mobile app, CI |
| [Credits](#credits) | Where each language pack's words come from |

Contact: [hello@fluencyarcade.com](mailto:hello@fluencyarcade.com)

---

## Developer reference

The detail behind the sections above. Code comments and docs point here (for example "README: Accounts").

### Checks and CI

Run commands from the repo root: its scripts run in every workspace (`pnpm lint`, `pnpm typecheck`, `pnpm test`) or pass on to the one that owns them (`pnpm dev`, `pnpm build`, `pnpm db:migrate`, `pnpm check:packs`). `pnpm install` also installs the git hooks (`.husky/`): format and lint-fix on commit, quick checks on push. On Vercel the project's Root Directory is `apps/web`. Rename the game in `packages/core/src/config/game.ts` (`GAME_NAME`).

**Mobile app builds** (`.github/workflows/mobile-builds.yml`) build the mobile app natively, unsigned, only on pull requests that change something the native build reads (the app config, development env file, icons and splash image, dependencies, Node version, setup action or the workflow itself; the full list is the workflow's `paths`), as two checks: **iPhone app build** (macOS: `expo prebuild --platform ios`, `pod install` with the pods cached between runs, then a Debug build of the arm64 simulator slice only with `xcodebuild`) and **Android app build** (Ubuntu: `expo prebuild --platform android`, then `./gradlew assembleDebug`). The native folders are generated during the run and never committed. The Debug builds don't bundle the app's JavaScript, so a pull request that changes only app or shared source doesn't start them. These checks aren't required, so pull requests without them can still merge.

**Mobile app update** (`.github/workflows/mobile-update.yml`) runs on every push to `main`, never on pull requests, and publishes an Expo update to the `production` channel (see **Updates** under Mobile app).

**Checks** (`.github/workflows/checks.yml`) run on every pull request and again in the merge queue, on the very commit that lands, so not on `main` as well.

**Game app** (`.github/workflows/game-app.yml`) runs on pull requests that change the mobile app or the shared package, as two checks: **Game app build** (the mobile app exported for browsers) and **Game app browser tests** (`apps/web/e2e/game-app/` on the exported files in desktop Chromium and WebKit, with their own config, `playwright.gameApp.config.ts`). Not required, so pull requests without them can still merge.

**API** (`.github/workflows/api.yml`) runs on pull requests that change the API, the server code, core or today's site's routes, as one check, **API checks**: it builds the Worker and runs `pnpm test:api` (see [API](#api)). Not required, so pull requests without it can still merge.

**API staging** (`.github/workflows/api-staging.yml`) runs on a push to `main` that changes the API, the server code, core or the migrations, and deploys the API to its staging address. **API live** (`.github/workflows/api-live.yml`) deploys the live one, only when someone starts it by hand (see [API](#api)).

**Browser tests** (`.github/workflows/browser-tests.yml`) run the E2E tests in `apps/web/e2e/` on every pull request as four checks, each browser split into two shards with Playwright's `--shard`: **Browser tests (desktop Chromium, 1 of 2)**, **Browser tests (desktop Chromium, 2 of 2)**, **Browser tests (phone WebKit, 1 of 2)** and **Browser tests (phone WebKit, 2 of 2)**: Playwright plays a production build as a guest or a signed-in player would, against a throwaway Postgres behind Neon's local HTTP proxy, empty and migrated for each run (ADR 0021). On CI the browsers run in Playwright's Docker image, so nothing is installed for them. Run them locally with Docker running:

```bash
pnpm test:e2e                                       # both projects
pnpm test:e2e --project=desktop e2e/daily.spec.ts    # Playwright's arguments pass through
```

It starts the database (`e2e/compose.yml`), migrates it, builds and serves the app on port 3387 (or reuses a server already there), runs the tests and removes the database again. Shared helpers live in `e2e/fixtures/`; a test signed in uses the `signedIn` fixture (`e2e/fixtures/signedIn.ts`); traces of failed tests are in `test-results/`.

### Layout

Paths starting `src/`, `e2e/`, `scripts/` or `drizzle/` are the web app's, under `apps/web/`; the shared package's are written in full, and so are the mobile app's (`apps/mobile/…`).

| Path | What lives there |
| --- | --- |
| `packages/core/src/config/game.ts` | Game name, default pack id, duel rules (hearts, fuse, scoring) |
| `packages/core/src/i18n/en.ts`, `ko.ts` | All interface text: one messages file per interface language (`interfaceLangs.ts`; each the same keys as `en.ts`, ADR 0037), loaded by `src/i18n/request.ts`, which sits with the rest of the next-intl setup in `src/i18n/`, and read through `useTranslations()` or `getTranslations()` |
| `packages/core/src/packs/<id>/` | A language pack: `meta.json`, `words.json`, `phrases.json`, `grammar.json`, `gaps.json`, `feedback.json`, `matching.json`, and `content.ts`, which the registry imports for the pack's words, phrases, gaps and grammar points |
| `packages/core/src/packs/en/`, `packages/core/src/packs/en-<base>/` | The shared English course (the English side of every course teaching English, with `numberWords.ts`) and one translation layer per base language, keyed by its ids, which the registry joins into a pack (`course.ts`, ADR 0036) |
| `packages/core/src/packs/schema.ts` | Pack schemas (zod); `packages/core/src/packs/types.ts` infers the types from them |
| `packages/core/src/packs/index.ts` | Pack registry (the only way game code reads pack content) and font loading |
| `packages/core/scripts/` | `pnpm check:packs` validates every pack; `pnpm packs:ids` gives new entries an id |
| `packages/core/src/game/` | The rules every mode and both apps share: the duel reducer, the round types (`types.ts`) and each minigame's rounds (`minigames/<minigame>/*Rounds.ts`), with their tests |
| `packages/core/src/features/<area>/` | An area's plain rules that both apps and the server read: the daily challenge's set and rounds (`daily/dailySet.ts`), UTC day, run check and streak (`daily/daily.ts`), what a duel sends to word history (`duel/`), and game over's tip (`coach/`), with their tests |
| `apps/mobile/` | The mobile app (Expo, Expo Router): its screens in `src/app/`, an area's parts in `src/features/<area>/` (`language`, `hub`, `arcade`, `duel`, `daily`, `story`, `account`, `coach`, `settings`, `sound`), each minigame's controls or play area in `src/game/minigames/<minigame>/` (listed in `mobileMinigames.ts`), the solo duel's controller `src/game/useSoloDuel.ts` on its round clock (`useRoundClock.ts`), and `src/theme/theme.ts`, the colours, fonts and sizes copied from the web app's `globals.css`. See [Mobile app](#mobile-app) |
| `src/features/<area>/` | One folder per area of the game (`hub`, `arcade`, `duel`, `daily`, `study`, `wordbook`, `anki`, `coach`, `learn`, `legal`, `account`, `language`, `settings`, `sound`, `challenge-rating`): its components, CSS modules, hooks, logic and tests together (ADR 0019) |
| `src/features/<area>/server/` | That area's server actions and queries; `server/data/` holds its reads made with each page in its Suspense hole (ADR 0018) |
| `src/features/account/progress.ts` | Best scores, for accounts only: a guest has none |
| `src/features/account/useAccount.ts` | The account the page read on the server; sign in, link, sign out and delete |
| `packages/core/src/game/duel.ts` | Pure duel reducer shared by every minigame |
| `src/game/useDuel.ts` | Solo controller: fuse timer, CPU rival, best scores |
| `src/game/` | The web side of the duel engine: the controllers and clocks (`useDuel.ts`), and the minigame module types (`types.ts`); mode-specific logic lives in its feature |
| `src/game/minigames/` | The registry (`index.ts`), one folder per minigame (module, controls, hooks, CSS; its rounds are in core), and `shared/` for parts several minigames use |
| `src/components/` | Site-wide parts only: menu screen, top bar, page skeletons, fallbacks, how-to panel, `LangSpan`; `icons/` holds the icons |
| `src/components/ui/` | Shared controls (Button, Dialog and the stylesheet are in `packages/web-ui`, which the new website uses too): Button, Choice button, Text input, Dialog, Menu, Toggle group, Panel, and the pixel heart (Radix behaviour, our pixel styles; ADR 0013) |
| `src/lib/` | Generic helpers and hooks only: dates, keys, swipe, paging, stored settings |
| `packages/core/src/lib/` | The generic helpers the rules use: answer matching (`matching.ts`), random, script |
| `packages/server/src/` | The server code the API and today's site share (ADR 0046): the Drizzle schema (`schema.ts`), database, Better Auth (`auth.ts`), emails and the duel write; every API route in `routes/`; an area's reads and checks in `features/<area>/` |
| `apps/api/` | The API: its addresses in `src/app.ts`, its checks in `tests/`. See [API](#api) |
| `src/server/` | What only today's site's pages need: the session for a page, and the server actions several areas share (`reads.ts`: the few reads made after the player acts) |
| `src/server/data/` | Reads several areas share, made with each page in its Suspense hole: the current user, best scores, the screen's account data (ADR 0018) |
| `drizzle/` | Generated SQL migrations |

### Pack content

A pack's content is **items** (what the player learns) and **prompts** (one way of asking about an item); see ADR 0007. Every entry has an envelope (`id`, `kind`, and `tests` on prompts) and a payload for its kind, one entry per line:

| File | Kind | Payload |
| --- | --- | --- |
| `words.json` | item, `word` | `target` (a word with more than one meaning gets context, `bat (animal)`, which players needn't type), optional `targetAlt`, `base` (accepted answers, main one first; a vague meaning gets a clarifier, `to lose (an item)`, which players needn't type), `tier` (1 easiest to 3; ADR 0009), optional `everyday: true` (an everyday word, for the daily challenge), optional `topics` (one or two of the shared topic ids in `packages/core/src/packs/topics.ts` that the word clearly fits; give every new word its topics where it fits one, and none where it doesn't; ADR 0035), optional `wordType` (`noun`, `verb`, `adjective` or `other`, from `packages/core/src/packs/wordTypes.ts`, by the word's class in the target language in the meaning its `base` names; give every new word one; ADR 0038) |
| `phrases.json` | item, `phrase` | `target` (a whole phrase, `계산서 주세요`), `base` (accepted meanings, main one first), `tier` (ADR 0031); `[]` in a pack with none yet |
| `grammar.json` | item, `grammar` | `target` (e.g. `을/를`), `base` (short description), `tier` (1 easiest to 3, set by hand; ADR 0009), `group` (one of the shared grammar groups in `packages/core/src/packs/grammarGroups.ts`; every new grammar point needs one; ADR 0038) |
| `gaps.json` | prompt, `gap` | `tests` (an item id), `sentence` with one `___`, `translation`, `answer`, `options`, optional `topics` (one or two shared topic ids for what the whole sentence is about, not its tested item; give every new gap sentence its topics where it clearly fits one, and none where its subject is unclear; ADR 0035) |

A Word Strike round asks a word item directly; a gap tests the one item named by `tests`.

- **Adjectives** show the masculine singular (`target`). In packs whose adjectives agree, the feminine singular goes in `targetAlt` when it is spelt differently, so it counts as right too, and on the list in `packages/core/src/packs/feminineAdjectives.test.mts`; plurals stay out. Gap sentences test agreement on purpose.
- **Ids are forever.** Word history points at item ids, so never change or reuse one, even to fix a typo in the word. Homographs get one entry and id per meaning (`눈.eye`, `눈.snow`).
- **Retire, don't delete.** Set `"retired": true` on an entry to stop asking it; prompts that test a retired item stop too.
- **Adding entries:** write them without `id`/`kind`, run `pnpm packs:ids` (it only fills in missing ids), add `tests` to new gaps, then run `pnpm check:packs`.

`pnpm check:packs` validates every pack against `packages/core/src/packs/schema.ts`: no unknown fields, ids unique across the pack, every `tests` pointing to an item, the answer among the options, exactly one `___` per sentence, and a flag whose rectangles lie on its grid.

#### Word notes

A pack may have `notes.json`: a list of `{ "itemId": "<word or phrase item id>", "note": "<text>" }`, one entry per line. When Stik names a word the player keeps missing (the hub's missed-words tip, and the game over and daily result tips that name a word), its note follows as a second sentence in the same bubble. Notes are optional, on word and phrase items only; a pack that adds the file also adds its `notes.ts` and its `loadNotes` line in the registry (`packages/core/src/packs/index.ts`; `loadWordNotes` loads them only when asked, never in the pack shell). `pnpm check:packs` checks every `itemId` is a word or phrase item in the pack, no item has two notes, each note is 1 to 90 characters and no note has a `{` placeholder; `pnpm test` checks the loader is there.

A pack may have `scenes.json`, its story mode scenes (#594; Korean's, Spanish's, French's, Polish's and Japanese's so far): each an `id`, an English `name`, a `target` name, an `icon` (one of `SCENE_ICONS` in `packages/core/src/packs/schema.ts`), `"premium": true` for a premium story (#1471, ADR 0040; after every free scene) and its `lines`, each with its `speaker` (`staff` or `you`), `target` and `base` text, the `items` it uses (`{ "id": "<item id>" }`, with `"form"` when the line says the item in another form, such as 주세요 for 주다), any other `accepted` answers (for a pack written with kanji, the line in kana too) and, for a line written without spaces, its `tiles`: the line split into word tiles by hand, as a gap prompt's are, which Easy's Sentence building round deals. A pack that adds the file also adds `loadScenes` to its entry in `packs/index.ts`. `pnpm check:packs` checks the scenes against the schema, every item is the pack's and each form is in its line, a line's tiles join back into it, ids are unique, no free scene comes after a premium one, the first is free, and every scene has a YOU line and every YOU line an item.

- A note must help the player **recall the meaning** or **tell the word apart** from one it is confused with. No note is better than a filler note ("This is a common word").
- Kinds of note, in order of usefulness:
  1. **Same spelling, other meaning** (a homograph in the pack): "Not 눈 (eye): this 눈 is snow."
  2. **Confusable pair** (a word in the pack that looks, sounds or means nearly the same): "이기다 is to win; to lose is 지다."
  3. **Build-up hook** (the parts the word is made of, when real): "학교: 학 (learning, as in 학생) + 교 (school)."
  4. **False friend** (looks like an English word with another meaning): "Actuellement means currently, not actually."
  5. **Usage**: when the word is used, if that is what trips players up: "Used for cooked rice and for a meal, not raw rice (쌀)."
- At most 90 characters, in plain words of the pack's base language (English in the packs learned from English), one or two short clauses. Target-language words are written in the pack's script, as the pack shows them. Every form or meaning quoted must be correct; the reviewer checks each one.
- Never contradict the item's accepted answers (`base`), and never give away a different item's answer as this item's meaning.

### Adding a language pack

1. Copy `packages/core/src/packs/ko-en/` to a new folder named after the pack id and replace the data (see Pack content). `content.ts` is copied as it is.
2. Every pack's words font is Jua, declared once with `next/font` (`src/fonts/words.ts`, ADR 0003); interface text stays in the pixel font. Letters Jua lacks (accents, ¿ ¡, typographic quotes) are drawn by the self-hosted fill font, Nunito ExtraBold (`src/fonts/fill.ts`). If the pack's script has characters neither font draws (kana, kanji, Chinese characters), list system fonts for them in `meta.json` → `fonts.system`, by name, tried in turn (copy them from `ja-en` or `zh-en`).
3. Set `dir`, `wordBreak` and `nativeName` per language in `meta.json`, and for the target language `voices`: the device voices that speak it well, best first, each with its gender: Apple's, Windows' (Edge Natural and older) and Google's. A device voice matches when its name contains the listed name. The mobile app's Listening and story mode pick from these (the web names a voice only where the browser marks none of the language's default, as Chrome, then the best installed one, #926; otherwise the device says it in the player's own voice for the language, #838): each word with the best female or the best male one, at random, skips Apple's novelty voices such as Eddy, and takes another voice of the language when none of these is installed.
4. Draw its flag in `meta.json` → `flag`: the flag of the language's best-known country as pixel art on a 24 × 16 grid, one entry per colour (`fill`, `#RRGGBB`) with its rectangles as `[x, y, width, height]`, drawn in order (copy a pack's and change it). The language step shows it on the language's tile.
5. Register it in `packages/core/src/packs/index.ts` (a course that teaches English, in `packages/core/src/packs/englishCourses.ts`). The language step lists it by itself for players who speak its base language, and a minigame's card shows only if the pack has content for it. The language pages (`/learn/<language>`) list the packs learned from English (#1067). A base language needs interface text first: a messages file in `packages/core/src/i18n/` and an entry in `INTERFACE_LANGS` (ADR 0037).
6. Run `pnpm check:packs`.

A course teaching English is not a copied pack: add a translation layer `packages/core/src/packs/en-<base>/` (copy `en-ko/`), translating every entry of the shared course `en/` by its id, and register it as `en-ko` is (ADR 0036). Its `meta.json` names English in the base language (`targetName`), for the language step's tile. `pnpm check:packs` names every entry, scene line or breakdown part it leaves out. A new English entry goes in `en/` with its translation in every layer, in the same PR.

### Adding a minigame

Write a module that implements `Minigame` (`src/game/types.ts`): its rounds file, in `packages/core/src/game/minigames/<minigame>/`, builds `Round`s from the pack (reading entries through the registry, skipping retired ones via `askableWords`/`askableGaps`, and setting each round's `itemId`, `promptId`, `promptKind` and `tier`; set `usesDifficulty` if it draws by `opts.difficulty`) and the module, in the web app, renders its own controls and its three `HowTo` steps (shown in HOW TO PLAY on its ready screen). Hearts, scoring, fuse, banners and effects come from the shared duel. Put its files in their own folder, `src/game/minigames/<minigame>/` (kebab-case), and parts several minigames use in `src/game/minigames/shared/`. Then add it to `src/game/minigames/index.ts` (and, for a card on the ARCADE page, to `ARCADE_GAMES` in `packages/core/src/features/arcade/arcadeGames.ts`, with its chips in `src/features/arcade/GameChips.tsx`; ADR 0031), and give it a label in `modes` and steps and a rule in `minigameInfo` in each interface text set (`packages/core/src/i18n/en.ts`, ...).

### Accounts

Postgres (Neon, through the Vercel Marketplace) with Drizzle, and Better Auth for OAuth sign-in with Google, GitHub, Discord and Apple, and for email and password. Decisions are in ADR 0006.

**Databases**: local development, agents included, uses a Postgres in Docker behind Neon's local HTTP proxy (`apps/web/compose.yml`), one shared by all worktrees. `pnpm db:up` starts it and returns once it answers; it needs Docker running (on a Mac, for example, `colima start`). `pnpm db:down` stops it and keeps its data. It runs beside the browser tests' throwaway database, on its own ports. Prod is a Neon project of its own; the separate Neon project `fluency-arcade-dev` stays as a fallback for local development, with its own connection strings in `.env.local`. `.env.local` holds dev values only, and prod values live only in Vercel's Production environment. On a development database you, and agents, may run migrations and write test data, accounts included. `pnpm db:reset:dev` prints how to empty the local one. `pnpm db:demo-account` makes Demo Player, a fake account with word history for demos, on a development database only, with premium unless run with `--no-premium` (`docs/agents/orca-bot.md`, Demo recording).

**Local setup**

1. Copy `.env.example` to `.env.local`; each value's comment says where its dev value comes from. `vercel link` to the Word Duel project and `vercel env pull .env.local` fills most of them from the Development environment (`BETTER_AUTH_URL=http://localhost:3000`), but the Neon integration gives it prod's database: put back `.env.example`'s `DATABASE_URL` and `DATABASE_URL_UNPOOLED`, the local database, and delete the `PG*` and `POSTGRES_*` lines. Put local-only overrides in `.env.development.local`, which the pull doesn't touch.
2. Without Vercel access, keep `.env.example`'s database URLs and fill the rest of `.env.local` by hand: `BETTER_AUTH_SECRET` (`openssl rand -base64 32`), `BETTER_AUTH_URL=http://localhost:3000`, and a client id and secret for each provider. A provider without both is left out. `OPERATOR_NAME` and `OPERATOR_EMAIL` name the operator on the Privacy Policy and Terms of Service; without them local builds and previews show placeholders, and a production build fails.
3. `pnpm db:up` to start the local database, then `pnpm db:migrate` to create the tables. It names the host it migrates: check that it's `db.localtest.me:5433`.

In Vercel, `BETTER_AUTH_URL` and `BETTER_AUTH_SECRET` have different values for Production and Development. Google uses one app for both. `OPERATOR_NAME` and `OPERATOR_EMAIL` must be set for Production; they're read at build time, so a change needs a redeploy.

**OAuth apps**: each provider needs the callback `<BETTER_AUTH_URL>/api/auth/callback/<google|apple>`, once for `http://localhost:3000` and once for production. Apple accepts only HTTPS return URLs, so it is set up for production only; without its keys today's site doesn't show the Apple button. The app and the new website always do, so the API they use needs the keys before they go live.

**Sign in with Apple** (needs the Apple Developer Program, $99 a year):

1. At [developer.apple.com/account](https://developer.apple.com/account) → Certificates, Identifiers & Profiles → Identifiers, add an **App ID** (type App, any description, bundle id `com.fluencyarcade.app`, the mobile app's, so the store release can use it too) with **Sign in with Apple** ticked. Note the **Team ID** shown at the top right of the page.
2. Add a **Services ID** (Identifiers → + → Services IDs), for example `com.fluencyarcade.web`: this is `APPLE_CLIENT_ID`. Tick **Sign in with Apple** → Configure: primary App ID the one from step 1, domain `www.fluencyarcade.com`, return URL `https://www.fluencyarcade.com/api/auth/callback/apple`.
3. Keys → +, name it, tick **Sign in with Apple** → Configure → the App ID from step 1, register, and download the `.p8` file (only once). Note its **Key ID**.
4. Make the client secret, a JWT signed with the key that Apple accepts for at most 6 months:

   ```sh
   TEAM_ID=… KEY_ID=… CLIENT_ID=com.fluencyarcade.web KEY_FILE=AuthKey_….p8 node -e '
   const { createPrivateKey, sign } = require("node:crypto");
   const e = process.env, now = Math.floor(Date.now() / 1000);
   const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
   const data = b64({ alg: "ES256", kid: e.KEY_ID }) + "." + b64({ iss: e.TEAM_ID, iat: now, exp: now + 180 * 86400, aud: "https://appleid.apple.com", sub: e.CLIENT_ID });
   const key = createPrivateKey(require("node:fs").readFileSync(e.KEY_FILE));
   console.log(data + "." + sign("sha256", Buffer.from(data), { key, dsaEncoding: "ieee-p1363" }).toString("base64url"));'
   ```

5. In Vercel's Production environment, set `APPLE_CLIENT_ID` to the Services ID and `APPLE_CLIENT_SECRET` to the printed JWT, then redeploy. Repeat step 4 and 5 before the 6 months run out, or Apple sign-in stops working; keep the `.p8` file somewhere safe for that.

**Email and password**: the confirm and reset emails go out through [Resend](https://resend.com) from `hello@fluencyarcade.com`. Without `RESEND_API_KEY` (local, CI, demos and previews) the server logs each email's link instead (`Email not sent (no RESEND_API_KEY): …` in the server's output): open that link to confirm an email or reset a password. The production deployment never logs links: without the key, sign-up and FORGOT PASSWORD? say they didn't work. To send real email in production:

1. Make a Resend account (the free tier sends 3,000 emails a month, 100 a day) and add the domain `fluencyarcade.com`. Add the DNS records it gives at 123reg; they don't touch the existing hello@ forwarding.
2. Once Resend shows the domain verified, make an API key with sending access and set it as `RESEND_API_KEY` in Vercel's Production environment, then redeploy.

**Feedback**: the account menu's SEND FEEDBACK opens Sentry's User Feedback form, which sends to the web Sentry project (ADR 0020). It shows only when `NEXT_PUBLIC_SENTRY_DSN` is set, so locally it needs that line in `.env.local`. The email to Matt for each new one is a Sentry issue alert on the User Feedback category, set in Sentry's dashboard.

**Schema changes** (ADR 0014): edit `packages/server/src/schema.ts`, run `pnpm db:generate` and commit the new file in `drizzle/`, then `pnpm db:migrate` to apply it to the local database. Never edit a migration that is already on `main`; add a new one.

- On the PR, the Migration test makes a throwaway Neon branch from prod, migrates it twice (the second run must find nothing), checks that `schema.ts` and `drizzle/` agree, runs the tests against it and deletes it, even on failure. A PR that touches neither passes in seconds. It needs the `NEON_API_KEY` secret and the `NEON_PROJECT_ID` variable in the repo's Actions settings.
- On merge, the Vercel production build applies the pending migrations before `next build`, holding an advisory lock. A failing migration fails the deploy, and the previous deployment keeps serving. Every other build prints that it skips.
- Migrations must work with the code that is live now: new tables, and new columns that are nullable or have a default. A destructive change takes two PRs: first stop using the column or table, then drop it once that is deployed (`docs/standards/architecture-and-data.md` §7).
- Escape hatch, Matt only: `pnpm db:migrate:prod` asks for prod's direct connection string (Neon console → Word Duel → Connect → branch main, pooling off; it isn't shown or saved), shows the host and migrates once you type yes. It needs no Vercel CLI.

Better Auth's four tables (user, session, account, verification) must keep its field names.

Server actions (in `src/server/` and each feature's `server/` folder) check the session themselves; never trust a user id sent from the browser.

### API

`apps/api` will answer `/api` for every app when the move off Next.js is done (#1516, ADR 0046); today's site answers it until then, with the same code from `packages/server`. It runs in Cloudflare's runtime on your machine, and needs no Cloudflare account:

```bash
pnpm db:up
pnpm dev:api
```

It listens on http://localhost:8787 and takes its settings from `apps/web/.env.local`, today's site's (Accounts, Local setup), so it uses the same local development database. Only this command runs without a `BETTER_AUTH_SECRET`: anywhere else the API then answers every request with an empty 500. Emails aren't sent: their links are in its output.

Its settings beyond today's site's:

- `LIVE_SITE`: `true` only on the live API. Without it the API is a test copy, which emails nobody but the addresses on `EMAIL_ALLOW_LIST` (separated by commas).
- `SITE_URL`: the site's address, which emails link to.
- `AUTH_COOKIE_DOMAIN`: the parent domain one sign-in covers (`fluencyarcade.com`). Setting it signs everyone out once (ADR 0006). Today's site reads it too: set it on both together. Each time it changes, on or off, give both the same new `BETTER_AUTH_SECRET` with it, or an older sign-in could come back. Go back by changing the settings, never by restoring an old deployment. Not set anywhere yet.
- `BETTER_AUTH_TRUSTED_ORIGINS`: our other sites' addresses, separated by commas.
- `SENTRY_DSN`: where errors are reported, and `SENTRY_ENVIRONMENT` the name they carry (`staging` or `production`).

**Staging** is https://fluency-arcade-api-staging.fluencyarcade.workers.dev, on a Neon project of its own (free, London, the live database's Postgres version), which starts empty: no player's data goes in, and it is tried with accounts made there. Its direct address (Neon's Connect, connection pooling off) is the secret `DATABASE_URL` of the `staging` environment. A push to `main` that changes the API deploys it (`.github/workflows/api-staging.yml`): the migrations run first, and if one fails the running version stays. Without that secret nothing is deployed, and the run says so. It refuses the live database's host, which it knows from the secret `NEON_PROD_HOST` (the direct one, without `-pooler`), and fails without it. Delete the project when the move is done (#1516).

**Going live** is a step of its own: Actions → API live → Run workflow, on `main`. It stops while the `live` environment lacks one of its settings, and the live Worker has no address on the internet until the switch. It runs no migrations: today's site's production build still does (ADR 0014).

**Undo a deploy** with one command, after `pnpm --filter @fluency-arcade/api exec wrangler login` once on your machine:

```bash
pnpm --filter @fluency-arcade/api exec wrangler rollback --env staging
```

It puts the version before back; name a version (`wrangler versions list --env staging`) to go further back, and use `--env live` for the live one. The database stays as it is: migrations work with the code before them too. After giving staging a new database, deploy again instead of going back: an older version keeps the older address. The next push to `main` deploys again.

**Settings and secrets**: what may be read is in `apps/api/wrangler.jsonc`, for staging and live apart. Secrets are in the repo's Settings → Environments, `staging` and `live`, which only `main` can use; each deploy hands them to Cloudflare. Both take `DATABASE_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET`, `RESEND_API_KEY`, `SENTRY_DSN` and `SENTRY_AUTH_TOKEN` (uploads the source maps), and the variables `SENTRY_ORG` and `SENTRY_PROJECT`; `live` takes `BETTER_AUTH_SECRET` too, and needs them all. Staging makes its own `BETTER_AUTH_SECRET` and works with only its database: a provider with no secret can't sign in, and with no `RESEND_API_KEY` the link of an email to an address on the list is in the Worker's log. `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are the repo's own Actions secrets for now, which a workflow on any pushed branch can use: before `live` gets any secret, put both in both environments and delete the repo's copies. The workflows need no change for that.

`pnpm test:api` runs its checks with Docker running, in about two minutes: it starts the browser tests' throwaway database, the built Worker four times (port 8788; 8790 with no sign-in secret; 8791 with a parent domain, asked at `www.localtest.me` and `play.localtest.me`, public names for this computer, as the database's is, so the checks need a connection that looks them up; 8792 with no database), a stand-in for the website's Worker (8793), stand-ins for Sentry and Resend (8794) and a production build of today's site (3389). It compares their answers to every request the phone app makes, then checks that a duel is saved whole and once, that accounts stay apart, sign-in from sign-up to deletion and across two sites, sign-in's protections and limits, and what an error report holds. Name a file to run one: `pnpm test:api tests/saves.test.mts`. `pnpm build:api` bundles the Worker and prints its size; it uploads nothing.

### New website

`apps/site` replaces the web app's public pages when the move off Next.js is done (#1516, ADR 0044). It has the Learn pages, the Privacy Policy, the Terms of Service, the Credits, sign-in, the account page and the signed-in player's Wordbook (with its word stats pages, gallery and Anki export) and Progress page so far.

```bash
cp -n apps/site/.env.example apps/site/.env.local
pnpm dev:site
pnpm build:site
pnpm --filter @fluency-arcade/site preview
```

`preview` serves the last build in Cloudflare's runtime. No Cloudflare account is needed. `SITE_URL` (the live address), `PLAY_URL` (the game app's) and `API_URL` are settings in `apps/site/wrangler.jsonc`. `API_URL` is empty there: the signed-in pages read the API's Worker by the `API` binding, and only local development and tests name an address instead. `OPERATOR_NAME` and `OPERATOR_EMAIL`, which the legal pages name, are read when it is built, and every build fails without them (`apps/site/.env.local` here, the build's environment elsewhere). `pnpm --filter @fluency-arcade/site test:build` compares its pages with the web app's; build both first, with the same `OPERATOR_NAME` and `OPERATOR_EMAIL`, the web app with `VERCEL_PROJECT_PRODUCTION_URL=www.fluencyarcade.com pnpm build`. CI does this and runs its browser tests (`.github/workflows/website.yml`).

To sign in locally, run the web app too, trusting the website's address, and point the website at it in `apps/site/.env.local` (never committed). The website passes `/api` on to it, and the emails' links are printed in the web app's log:

```bash
printf 'API_URL=http://127.0.0.1:3000\nPLAY_URL=http://localhost:8081\n' >> apps/site/.env.local
BETTER_AUTH_URL=http://127.0.0.1:5173 pnpm dev </dev/null >/tmp/web-3000.log 2>&1 &
pnpm dev:site --host 127.0.0.1
```

Then open `http://127.0.0.1:5173`. The cookie `pnpm db:demo-account` prints signs Demo Player in there too. Google and Apple need that address on their own lists, so they can't be tried locally. `preview` doesn't pass `/api` on, and a build reads `apps/site/.env.local` too, over `wrangler.jsonc`.

The signed-in pages' browser tests need the test database, so they are in `apps/web/e2e/website` (`playwright.website.config.ts`), run by the same workflow.

The sharing images are plain files, `apps/site/public/share/<language>.png`, drawn once by the web app's image route (`apps/web/src/app/opengraph-image.tsx`) with each interface language given to `siteCopy`. When the logo or a language's `seo.tagline` changes, or a course is added, draw them again. After changing any app's `dependencies`, run `pnpm credits:libraries`: it writes both websites' library lists for their Credits.

### Mobile app

`apps/mobile` is the Expo app for iPhone and Android (ADR 0025): solo play of Wordbies, Avalanche run, Dance-off, Ticket office, Red pen and Road signs from the ARCADE list, each with its difficulty, Wordbies' language chip and ? under START on its ready screen (Word Strike, Gap Guard, Multiple choice, Sentence building and Matching pairs play from the Wordbook's practice and the daily challenge), with the web's sound effects and sound button, the daily challenge from the hub's DAILY card, daily training from the TRAINING card beside it once premium is on sale (its sets played as Multiple choice, Matching pairs, Gap Guard and Word Strike; read from `GET /api/packs/[packId]/training`, `apps/mobile/src/features/training/`), study mode from the Wordbook's PRACTISE (the web's options board, its decks read from `GET /api/packs/[packId]/study`, each studied as Flashcards or as a Word Strike, Multiple choice, Matching pairs, Gap Guard or Sentence building practice duel on its words), word lessons from its LESSONS (the web's lessons, each topic's done ones on the account, #1481), the Wordbook from its WORDBOOK, with the Progress page and the gallery (its last visit's paint kept on the device, #1455) from its ALL PROGRESS and GALLERY, the level check on the first screen for an account with no game yet, with TOPICS YOU KNOW? after its result (FIND MY LEVEL in each game's HOW TO PLAY retakes it; ADR 0032), story mode from its STORY card (the scene list, each scene's LISTEN with the device's voices, WORDS and its game at Easy, Medium or Hard; progress read from `GET /api/packs/[packId]/story`), the account menu's WORDBOOK, DAILY, LANGUAGE, ACCOUNT and ABOUT rows, the language step's I SPEAK (it saves the player language on the account; without one the app follows the device's languages, and the language step offers that language's courses in its words), the interface in the chosen course's base language (ABOUT shows the app's version and opens the web's Credits, Privacy Policy and Terms in the browser sheet), and the account page (change the username, link and unlink sign-in methods, turn the daily reminder on or off with NOTIFICATIONS and, with premium, OFFLINE PLAY, which keeps the account's progress on the phone (ADR 0043), delete the account), all signed in to the player's account (the app has no guests: it opens on the language step, then sign-in, until a session is stored); with every rule, pack and message from `packages/core`. It needs Xcode (for the iOS Simulator) or Android Studio (for the emulator); there is no EAS build, and its store releases follow [`docs/mobile-release.md`](docs/mobile-release.md).

```sh
pnpm install
cd apps/mobile
pnpm ios       # expo run:ios: builds the app, installs it in the iOS Simulator and starts Metro
pnpm android   # expo run:android: the same for a running Android emulator or device
pnpm start     # Metro only, once the app is installed
```

#### Your own Android emulator

Several people or agents can each run the app at once, each on their own emulator instance with their own Metro and web app. Metro's port is Expo's `--port` (default 8081), and `expo run:android --port` builds it into the app; the API's address is `EXPO_PUBLIC_API_URL` (default `http://localhost:3000`, from `.env.development`), set in your own `apps/mobile/.env.development.local`, which Expo reads first. Pick an even emulator port no one else uses (5554 to 5682) and a Metro and web port to match, then from the repo root:

```sh
export ANDROID_HOME=~/Library/Android/sdk PATH=~/Library/Android/sdk/emulator:~/Library/Android/sdk/platform-tools:$PATH
EMU=5586 METRO=8186 API=3186 S=emulator-5586
emulator @Medium_Phone_API_37.0 -read-only -no-audio -port $EMU </dev/null >/tmp/emulator-$EMU.log 2>&1 &
adb -s $S wait-for-device; until [ "$(adb -s $S shell getprop sys.boot_completed | tr -d '\r')" = 1 ]; do sleep 2; done
pnpm dev --port $API </dev/null >/tmp/web-$API.log 2>&1 &
echo "EXPO_PUBLIC_API_URL=http://localhost:$API" >> apps/mobile/.env.development.local
adb -s $S reverse tcp:$API tcp:$API
adb -s $S reverse tcp:$METRO tcp:$METRO
adb -s $S uninstall com.fluencyarcade.app
pnpm --filter @fluency-arcade/mobile android --port $METRO --device $S </dev/null >/tmp/metro-$METRO.log 2>&1 &
until adb -s $S shell pm path com.fluencyarcade.app >/dev/null 2>&1; do sleep 5; done
adb -s $S shell pm grant com.fluencyarcade.app android.permission.ACCESS_LOCAL_NETWORK
adb -s $S shell input keyevent KEYCODE_WAKEUP
adb -s $S shell am start -S -n com.fluencyarcade.app/.MainActivity
```

- `S` is the emulator's serial, `emulator-<its port>`. `-read-only` lets instances of one AVD run side by side. `adb reverse` makes the emulator's `localhost:$API` and `localhost:$METRO` the Mac's. The `until` loops wait for the boot and for the install. `KEYCODE_WAKEUP` turns the screen on (the app waits while it is off) and `am start -S` opens the app afresh.
- The background lines take `</dev/null`, or a terminal suspends them (`suspended (tty input)`) and the install never comes; their output goes to `/tmp/emulator-$EMU.log`, `/tmp/web-$API.log` and `/tmp/metro-$METRO.log`.
- Without `ANDROID_HOME` the build stops with "SDK location not found".
- The emulator's AVD image may hold a build of the app made for another Metro port, which keeps the Metro address it saved; it then shows "Unable to load script" until you uninstall it (the `uninstall` line). In a `-read-only` instance the uninstall stays in your instance.
- Android 17 (API 37) asks the app for local network access on its first launch and loads nothing until it has it: the `pm grant` line allows it (tapping **Allow** does too).
- `expo run:android` sets up `adb reverse` for its Metro port on every running emulator, so use a Metro port no one else uses.
- `adb -s $S emu screenrecord screenshot shot.png` takes a screenshot; `adb exec-out screencap` can show the app black.
- Stop your emulator with `adb -s $S emu kill`.

#### The game app in a browser

The mobile app also builds for browsers (ADR 0045). It needs a session, so it calls the API at `/api` on its own address; in development Metro passes those calls on to the web app at `EXPO_PUBLIC_API_URL`, which must trust the app's address to let it sign in (`BETTER_AUTH_TRUSTED_ORIGINS`, Better Auth's own setting, a comma-separated list). Pick a web and a Metro port no one else uses, then from the repo root:

```sh
API=3186 METRO=8186
BETTER_AUTH_URL=http://localhost:$API BETTER_AUTH_TRUSTED_ORIGINS=http://localhost:$METRO,http://127.0.0.1:$METRO pnpm dev --port $API </dev/null >/tmp/web-$API.log 2>&1 &
EXPO_PUBLIC_API_URL=http://localhost:$API EXPO_PUBLIC_SITE_URL=http://localhost:$API BROWSER=none pnpm --filter @fluency-arcade/mobile web --port $METRO </dev/null >/tmp/metro-$METRO.log 2>&1 &
```

- Open `http://localhost:$METRO`. To be signed in without a real account, set the cookie `pnpm db:demo-account` prints on that address.
- Leave `CI` unset: with it Metro doesn't see your edits. After a change to `app.json`, start Metro once with `--clear`: it keeps the old settings otherwise.
- `EXPO_PUBLIC_SITE_URL` is the website the Wordbook, Progress and legal links go to; without it, the live site.
- `pnpm --filter @fluency-arcade/mobile build:web` writes the release build to `apps/mobile/dist/`: plain files, where every address that isn't a file answers with `index.html` and `/api` must reach the web app.
- A PLAY link opens a game: `/?course=ko-en&game=avalanche-run`, with `&grammar=<id>` for one grammar point. `?course=` on any other screen opens it in that course. A signed-out player signs in first, then gets the page they asked for.
- A page gets the website's desktop layout with `<WideScreen frame="menu">` (`"wordbook"` for the Wordbook's narrower page) around it in its route: `Screen` then draws it all at the window's step, so its `wide &&` styles (`useWide()`) are the website's `--s: 1` sizes. `AreaHeader` brings the sound and account buttons (`PageCorner`; the sound button alone with `account={false}`, inside a lesson), and with `PageBack` BACK and Escape (`escape={false}` where Escape must not leave); `WideScroll` is what scrolls under the bar, to the window's edges; `useArrowFocus(ref)` the arrow keys between the controls inside `ref`, `useTileFocus` the focus on a board's first tile at each new board and after a resize, `useFirstFocus()` the control the keys start on, `useGroupEnter()` Enter for a screen's next step while an answer has the focus, `hoverStyle` a button's hover on the light board, and `PixelDialog`'s `wideWidth` the website's width for a dialog.
- A game on the shared board (`Duel`) gets the website's desktop layout once its id is in `WIDE` in `apps/mobile/src/features/duel/Duel.tsx`, which puts `<WideScreen frame="duel">` around it. The score row, name plate, question, band, fuse, countdown, START and game over then need nothing more; the game's own controls take their desktop sizes from `useBoardStyles()` (null at phone width) and type that must fit from `fitStep`. `ChoiceControls` brings the number keys, arrows and first focus. A game's own play area is drawn at the window's step too, so its sizes are the website's `--s: 1`; `WordBank` has the desktop's word bank, with the number keys once it is given `tileRefs`. A game not in the list stays at phone width. The daily's quiz and a TRAINING set use the board without `Duel`: their routes put the frame around it, and `DuelFrame`'s `bar` takes the row over the board.
- Wordbies has a scene of its own: `wideLook` in `apps/mobile/src/features/wordbies/wordbiesLayout.ts` gives a desktop's sizes for it (art, tags, where Stik stands) and `useSceneLook()` hands them to its parts. A Wordbie sets off once the last has walked clear, so a size that changes how far that is can change the game's pace: `wordbiesPace.test.mts` fails if any window does.
- What differs in a browser is in `.web.ts` and `.web.tsx` files beside the phone's. TypeScript reads the phone's file, so both export the same names.
- `onePress` keeps a double-click's second click from pressing what the first press brought up; `Screen` does the same for a held Enter (`useNoHeldEnter`).
- A browser ignores `adjustsFontSizeToFit` and cuts a text at `numberOfLines`. At phone width a text that must be whole gets its size from `useNarrow()` (null in the phone app) with `fitWords` or `pickFont`; the shared answer buttons' is `useChoiceFonts`.
- Letters the two fonts lack (Japanese's, Chinese's) are drawn in the course's `fonts.system`, which `PackFonts` puts in `--pack-fonts`.

#### Install on your iPhone

A free Apple ID is enough: no paid developer account, EAS or TestFlight. The install is a Release build, so it runs without Metro and plays against the live site (`apps/mobile/.env.production`).

The first time, with a cable:

1. In Xcode, open **Settings → Accounts** and sign in with your Apple ID.
2. Plug the iPhone into the Mac, unlock it and tap **Trust** when it asks about this computer.
3. On the iPhone, turn on **Settings → Privacy & Security → Developer Mode** and restart when it asks (the switch shows up once Xcode has seen the phone).
4. If `app.json` changed since `apps/mobile/ios` was made, run `npx expo prebuild --clean` in `apps/mobile` first (see `docs/mobile-release.md`: Content updates; then do step 5 as well). Run `pnpm --filter @fluency-arcade/mobile ios --device --configuration Release` from the repo root and pick your iPhone. A Release build uploads its source maps to Sentry, so export `SENTRY_AUTH_TOKEN` in the shell first (or add `SENTRY_DISABLE_AUTO_UPLOAD=true` to build without uploading; see `docs/mobile-release.md`: Sentry token).
5. If the build stops on signing, open `apps/mobile/ios/FluencyArcade.xcworkspace`, select the **FluencyArcade** target, and under **Signing & Capabilities** pick your **(Personal Team)**. If Xcode says the bundle identifier is taken, set `ios.bundleIdentifier` in `app.json` to one of your own (for example `com.yourname.fluencyarcade`), but don't commit it. Then run step 4 again.
6. The first launch is blocked until you trust yourself: on the iPhone, open **Settings → General → VPN & Device Management**, tap your Apple ID under Developer App and tap **Trust**.

Later installs over Wi-Fi:

1. With the phone plugged in once, open Xcode's **Window → Devices and Simulators**, select the iPhone and tick **Connect via network**.
2. From then on, with the phone unlocked on the same Wi-Fi as the Mac, step 4 installs without the cable.

An app signed by a free Apple ID stops opening after 7 days. Run step 4 again to install it for another 7 days; your games and sign-in stay.

#### Updates and store releases

Pack content and other JavaScript-only changes reach installed apps through Expo Updates, without a store release; a native change needs a new store build. How to publish an update, make signed release builds and send them to TestFlight and Google Play is in [`docs/mobile-release.md`](docs/mobile-release.md), with the store listing, screenshots and privacy answers in `apps/mobile/store/`.

**Sound and speech.** The sound effects are WAV files in `apps/mobile/assets/sounds/`, rendered from core's note table (ADR 0016). After changing the table, run `pnpm --filter @fluency-arcade/mobile sounds` and commit the files; `pnpm test` fails while a sound has no file or a stale one. Listening says its word with `expo-speech`, the device's own Apple or Google voices, picked by core's voice rules (`packages/core/src/features/sound/voices.ts`); its card shows only when a voice speaks the language.

The first run makes the native projects in `apps/mobile/ios` and `apps/mobile/android` (not committed; configure them in `app.json`, never by hand, except the Android release signing that `docs/mobile-release.md` adds to each release build, and after changing `app.json` remake them with `npx expo prebuild --clean`: `expo run` only makes them when they are missing). Add a package with `pnpm exec expo install <package>`, which picks the version the Expo SDK needs. The app's checks (`lint`, `typecheck`, `test`, knip, formatting) run with the root ones; the native builds run on CI when a pull request changes what they read (see **Mobile app builds** under Checks and CI).

**Crash reports.** A Release build reports crashes and errors to the app's own Sentry project (ADR 0020), with `@sentry/react-native` set up as Sentry's Expo guide says (the config plugin in `app.json`, `metro.config.js`, `Sentry.init` and `Sentry.wrap` in `src/app/_layout.tsx`). Its DSN is `EXPO_PUBLIC_SENTRY_DSN` in `apps/mobile/.env.production`; `.env.development` has none, so a development build sends nothing. A report carries the account id and nothing else about the player. A Release build uploads its source maps and debug files so a report's stack trace is readable, which needs a Sentry auth token in the shell that runs the build (`docs/mobile-release.md`: Sentry token); `SENTRY_DISABLE_AUTO_UPLOAD=true` builds without uploading, and the reports' stack traces are then minified.

**Signing in and saving.** The app signs in through Better Auth's Expo plugin (ADR 0006): Apple on iPhone and Google sign in natively, sending the provider's ID token to the server. Google's client ids are `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` in `apps/mobile/.env.development` and `.env.production`; these are public config, not secrets. Google's Android client needs no id in the app, since Google matches it by package name and signing certificate's SHA-1. `apps/mobile/app.config.ts` adds the Google plugin, with the iOS client id reversed as its `iosUrlScheme`; without an iOS client id, iPhone signs in to Google in the browser sheet. The other providers' pages open in the system browser sheet and return to the app's `fluencyarcade://` scheme. The session's cookie is kept in the device's secure store. The app can't call server actions, so it uses API routes in `apps/web/src/app/api`, each a thin wrapper around the function the web's server action calls:

Every save below but the lessons', which name it in their body, names the account it was made as in the `X-Played-As` header: 412 with `{ reason: "another-account" }`, and nothing saved, when another one is signed in (`saverOf`, #1532; for Better Auth's own `unlink-account`, `link-social` and `delete-user` its `hooks.before` in `packages/server/src/auth.ts`, #1566). An app from before that sends none and saves to the one signed in.

| Route | What it does | Server action it matches |
| --- | --- | --- |
| `POST /api/duels` | Records a finished or abandoned duel: the duel, its round log and item stats | `recordDuel` |
| `GET /api/duels` | `{ played }`: whether the account has any game yet, for the level check on the first screen | (the web reads it with `/`) |
| `PUT /api/packs/[packId]/bests/[minigameId]` | Saves `{ score }` as the account's best, keeping the higher | `saveAccountBest` |
| `GET /api/packs/[packId]/bests/[minigameId]` | The account's best in that minigame | (the web reads it with the page) |
| `GET /api/packs/[packId]/due` | The account's due cards in the pack, most at risk first, which a solo duel works in early | `loadDueCards` |
| `GET /api/packs/[packId]/missed?kind=…` | The account's missed items for each prompt kind asked for, for a solo duel's comebacks | `loadMissedLists` |
| `GET /api/packs/[packId]/game-over?item=…` | Game over's reads: miss totals and word notes for the items one game missed | `loadGameOverReads` |
| `GET /api/packs/[packId]/daily` | Where the account stands today in the pack's daily challenge: the day, the streak, whether it is done. A daily run itself is recorded by `POST /api/duels`, with its `daily.day` | `loadDaily` |
| `GET /api/packs/[packId]/training` | The account's daily training today: the sets as kept, or as START would deal them at each word level, and whether START plays them (`open`). 404 while premium isn't on sale (ADR 0040), as the two below. A set's answers are recorded by `POST /api/duels`, with its `training.day` and `training.set` | (the web reads it with `/training`) |
| `POST /api/packs/[packId]/training` | START, with `{ level }`: deals today's training, or gives back the one already started; 409 when the account may not play it | `startTraining` |
| `GET /api/packs/[packId]/training/today` | `{ day, done, locked }` for the hub's TRAINING card; no sets are worked out | (the web reads it with the hub) |
| `GET /api/packs/[packId]/wordbook` | Every item of the account's Wordbook grouped by label, with PROGRESS's figures and what the Progress page's TROUBLE WORDS and WEAK SPOTS show; the app searches, filters and shows each group's first rows with core's rules. For a free account while premium is on sale, `today.locked` counts what is left out (ADR 0040) | (the web reads it with the page) |
| `GET /api/packs/[packId]/progress?window=…` | The Progress page's charts and PACK COVERAGE over the window, as the web reads them; `locked: true` when a free account's premium figures are left out (ADR 0040) | (the web reads it with the page) |
| `GET /api/packs/[packId]/progress/breakdown?window=…&by=…` | BREAKDOWN's rows for a game, difficulty, prompt, topic or grammar breakdown over the window, as the web's table reads them; none for a free account while premium is on sale | (the web reads it with the page) |
| `GET /api/packs/[packId]/study` | Study mode's decks: DUE each way and both, NEW WORDS at each difficulty, TROUBLE WORDS, LEARNING, JUST MET, SOLID and LAST GAME, each with its count and first card, and the average answer time | (the web reads it with `/study/session`) |
| `POST /api/packs/[packId]/study/deal` | A session's cards from one study set (`{ set, direction, difficulty, exercise?, size?, sceneId?, missedIds? }`; `size` left out (an app build from before #1094) deals each set's old session size); the session itself is recorded by `POST /api/duels`, with each round's `rating` | `loadStudyDeal` |
| `GET /api/packs/[packId]/words/[itemId]/stats` | An opened Wordbook row's stats (the web's own route); `locked` names the games whose figures are left out for a free account | (the web fetches it too) |
| `GET /api/packs/[packId]/lessons` | `{ done }`: the word lessons the account has done in the pack, their numbers by topic (ADR 0042) | (the web reads it with `/study/lessons`) |
| `POST /api/packs/[packId]/lessons` | Adds the done lessons in `{ account, done }`; one already there stays as it is. `account` is the one they were done as: 409 when another is signed in | `addLessons` |
| `GET /api/account/premium` | `{ onSale, premium, trialUsed, plan }`: whether premium shows, whether the account has it, whether it has had its free trial and, with premium, its plan (`{ period, until, store, renews }`) (ADR 0040) | (the web reads it on the server) |
| `POST /api/account/username` | Changes the account's username to `{ username }`, checked against every rule; answers `{ failure }`, null once saved | `changeUsername` |
| `POST /api/account/player-lang` | Changes the account's player language (I SPEAK) to `{ lang }`; answers `{ saved }` | `changePlayerLang` |
| `POST /api/auth/unlink-account` | Better Auth's own: removes the sign-in method `{ accountId }`, a row's `id` from its `GET /api/auth/list-accounts`. Refuses the last one, and a session over a day old (`freshSessionFailureOf` reads its error code) | `unlinkProvider` |

Every route answers 401 to a guest. The server's address is `EXPO_PUBLIC_API_URL`: `apps/mobile/.env.development` points it at the local web app (`http://localhost:3000`, so run `pnpm dev` too), and `apps/mobile/.env.production` points a Release build at the live site, `https://www.fluencyarcade.com` (Expo CLI picks the file by the build configuration). The Android emulator reaches the Mac's `localhost` after `adb reverse` ([Your own Android emulator](#your-own-android-emulator)). To run signed in without a real account, make the local database's Demo Player (`pnpm db:demo-account`) and put the value of the cookie it prints in `apps/mobile/.env.development.local` as `EXPO_PUBLIC_DEV_SESSION=<value>`: a development build then starts signed in as Demo Player.

## Credits

Each pack's credits are also in its `meta.json` and shown under the game screen.

### Korean pack

- Word selection: 국립국어원 (National Institute of Korean Language), *한국어 학습용 어휘 목록* (2003), nouns from grades A, B and C, which set their tiers 1, 2 and 3. KOGL Type 1 (attribution). <https://www.korean.go.kr/front_eng/down/down_02V.do?etc_seq=70>
- English answers: hand-edited, using glosses from [kengdic](https://github.com/garfieldnate/kengdic) (Joe Speigle and contributors) as reference. LGPL 2.0 or later; the repo README also offers MPL 2.0, and its `datapackage.json` lists CC BY-SA 3.0.

### English pack for Korean speakers

- Word selection and tiers: [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (Hermit Dave), English, OpenSubtitles 2018. CC BY-SA 4.0. Korean meanings, notes and sentences were written by hand.

### Spanish pack

- Word selection and tiers: Hermit Dave, [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (Spanish, OpenSubtitles 2018): each word's most frequent form ranked in the top 1,000, 3,000 or 6,000 sets tiers 1, 2 and 3 (ADR 0009). CC BY-SA 4.0.
- English answers: written by hand, with [English Wiktionary](https://en.wiktionary.org/) as reference. CC BY-SA 4.0.

### French pack

- Word selection and tiers: Hermit Dave, [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (French, OpenSubtitles 2018): each word's most frequent form ranked in the top 1,000, 3,000 or 6,000 sets tiers 1, 2 and 3 (ADR 0009). CC BY-SA 4.0.
- English answers: written by hand, with [English Wiktionary](https://en.wiktionary.org/) as reference. CC BY-SA 4.0.

### Polish pack

- Word selection and tiers: Hermit Dave, [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (Polish, OpenSubtitles 2018): each word's most frequent form ranked in the top 1,000, 3,000 or 6,000 sets tiers 1, 2 and 3 (ADR 0009). CC BY-SA 4.0.
- English answers and gap sentences: written by hand, with [English Wiktionary](https://en.wiktionary.org/) as reference for meanings and inflection tables. CC BY-SA 4.0.

### Japanese pack

- Word selection and tiers: Jonathan Waller's [JLPT vocabulary lists](https://www.tanos.co.uk/jlpt/) (tanos.co.uk): N5, N4 and N3 words are tiers 1, 2 and 3 (ADR 0009). CC BY.
- English answers and readings: written by hand, with [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html) (Electronic Dictionary Research and Development Group) as reference. CC BY-SA 4.0.

### Chinese pack

- Word selection, tiers and pinyin readings: drkameleon's [Complete HSK Vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) (HSK 2.0 lists): HSK 1 and 2 words are tier 1, HSK 3 tier 2 and HSK 4 tier 3 (ADR 0009). MIT.
- English answers and gap sentences: written by hand, with [CC-CEDICT](https://cc-cedict.org/wiki/) (MDBG) as reference for meanings and readings. CC BY-SA 4.0.


### German pack

- Word selection and tiers: Hermit Dave, [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (German, OpenSubtitles 2018): each word's most frequent form ranked in the top 1,000, 3,000 or 6,000 sets tiers 1, 2 and 3 (ADR 0009). CC BY-SA 4.0.
- English answers, gap sentences and notes: written by hand, with [English Wiktionary](https://en.wiktionary.org/) as reference for meanings and inflection tables. CC BY-SA 4.0.
