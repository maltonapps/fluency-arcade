# Code standards

Every agent follows these when building, and the reviewer checks every PR against them (see Review in `docs/agents/orca-bot.md`). Each rule says why in one line and, where it helps, points at code that already does it. Words in **bold** are `GLOSSARY.md` terms.

Paths: `src/…`, `e2e/`, `scripts/` and `drizzle/` are the web app's, under `apps/web/`. The shared packages' are written in full, `packages/core/src/…` (ADR 0025) and `packages/web-ui/src/…` (ADR 0044).

The rules live in grouped files under `docs/standards/`:

- [`correctness-and-types.md`](standards/correctness-and-types.md): empty and odd cases, retired items, late timers, repeatable server actions, async/await, errors, server input checks, and strict TypeScript.
- [`react-and-nextjs.md`](standards/react-and-nextjs.md): Suspense holes and server reads, effects, the reducer, keys, server and client components, caching, gates and memo.
- [`loading-states.md`](standards/loading-states.md): no blank pages, skeletons that match their screen, and game previews kept up to date.
- [`code-structure.md`](standards/code-structure.md): the smallest change, reuse, dead code, comments, file sizes, feature folders, re-exports, state and libraries before hand-rolled code.
- [`ui-and-accessibility.md`](standards/ui-and-accessibility.md): real elements, focus, keyboard play, `lang` and `dir`, contrast, reduced motion, the two fonts, pixel style, design rounds, no explanatory notes and flow buttons.
- [`architecture-and-data.md`](standards/architecture-and-data.md): ADRs, no language specifics, the pack registry, interface text, outcomes, matching, guest first, the database and migrations.
- [`mobile-and-core.md`](standards/mobile-and-core.md): which rules the mobile app follows and how, and core as plain TypeScript.
- [`formatting-and-naming.md`](standards/formatting-and-naming.md): Prettier, imports, one way to write each thing, names, blank lines, CSS order and accessibility lint.
- [`testing.md`](standards/testing.md): unit tests written first, which test to write, E2E and phone layout tests, and the checks before review.

A new rule goes in the group it belongs to, sharpening an existing rule rather than adding a near-duplicate; a new group file starts when none fits.

## Old section numbers

PRs, specs and code comments cite these numbers; each heading keeps its number.

| Section | File | Heading |
| --- | --- | --- |
| Preamble (mobile app) | `mobile-and-core.md` | Mobile app (from the preamble) |
| §1 Correctness | `correctness-and-types.md` | Correctness (§1) |
| §2 TypeScript | `correctness-and-types.md` | TypeScript (§2) |
| §3 Modern React and performance | `react-and-nextjs.md` | Modern React and performance (§3) |
| §3 Loading states, skeletons and previews | `loading-states.md` | Loading states, skeletons and previews (from §3) |
| §4 Simplicity and reuse | `code-structure.md` | Simplicity and reuse (§4) |
| §5 Size, state and structure | `code-structure.md` | Size, state and structure (§5) |
| §6 Accessibility | `ui-and-accessibility.md` | Accessibility (§6) |
| §7 Architecture and ADRs | `architecture-and-data.md` | Architecture and ADRs (§7) |
| §7 Two fonts, pixel style, design rounds, no explanatory notes | `ui-and-accessibility.md` | Fonts, pixel style and screens (from §7) |
| §7 Core is plain TypeScript | `mobile-and-core.md` | Core (from §7) |
| §8 Formatting and naming | `formatting-and-naming.md` | Formatting and naming (§8) |
| §9 Tests | `testing.md` | Tests (§9) |
| §10 Next.js and React | `react-and-nextjs.md` | Next.js and React (§10) |

## Severity

Every review finding gets one grade:

- **High**: a bug or wrong behaviour, a security or data issue, an accessibility blocker, breaking an ADR, a file or component over a size limit outside the grandfather list, a re-export, adding a file to the grandfather list, a strict TypeScript lint error, a promise chain (`.then`, `.catch`, `.finally`), an unexplained or unused disable, unformatted code or a broken formatting, naming or CSS lint rule (section 8), a broken Next.js lint rule or a file added to its grandfather list (section 10), or dead code knip reports (CI fails on all but the grandfather list anyway). Fixed before the PR is ready.
- **Medium**: a real cost to maintainability or performance, missing tests for changed logic or logic whose test wasn't written first, a missing or outdated E2E test for an added or changed player-facing flow (section 9), too much state (section 5), hand-rolled code for a solved problem with no why-comment, a type hole, an outdated React pattern with a real downside, or a break of an unlinted Next.js rule (section 10: a read in an effect that the server could render, a render-prop shell across the server/client boundary, a client-side gate, a read in a `"use server"` file, a polling read as a server action). Fixed before the PR is ready, unless the builder explains in the PR why not.
- **Low**: naming, small simplifications, nits. The builder fixes them or lists them in the PR as possible follow-ups.

Findings on code the PR didn't touch aren't graded; the reviewer may suggest them as `found-by-bot` issues instead.
