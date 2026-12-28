# The language picker is remembered per browser, cards show only with content, and Spanish accents are optional

The top bar has a **language picker**: a button naming the current pack's target language in its own words and font (한국어, Español) that opens a menu of every pack. Picking one switches the whole game to that pack: minigame cards, direction toggle, duels, Wordbook, best scores and word history, all of which were already kept per pack. The picker shows only when there are two or more packs. `DEFAULT_PACK_ID` in `src/config/game.ts` is the pack on a first visit (Korean).

The choice is remembered in this browser (`localStorage`, read and written inside try/catch), not on the account. It is a setting, not progress, so ADR 0008 still holds: guests keep no best scores or word history in the browser. The Single player (`/play`) and Wordbook pages stay static: they render the default pack on the server and switch to the stored choice in the browser. `/` renders only the bare grid until the browser picks the language step or the hub (see the update below).

A **minigame** card shows only when the pack has something for it to ask (`Minigame.hasContent`), so a pack can ship with Word Strike only and gain Gap Guard later without an empty card.

When typing Spanish, accents are optional (`ignoreDiacritics`): "arbol" counts for "árbol" and "nino" for "niño", and the reveal always shows the accented form. Answers are still strictly right or wrong; a missing accent is a spelling slip a learner makes while typing on an English keyboard, not a different word, and the pack leaves out pairs that differ only by an accent. Spanish articles are leading words, so "gato" and "el gato" both count; the article isn't checked against the noun's gender, but every prompt and reveal shows it.

## Update: the language step and remembered settings (#71)

Navigation now starts with a **language step** at `/` (design canvas round 20): a tile per pack, REMEMBER MY LANGUAGE and CONTINUE, which opens the hub. REMEMBER is on by default and kept in this browser like the pack: when it is on and a pack is stored, `/` goes straight to the hub; turning it off, on the step or with REMEMBER ON THIS DEVICE in the language picker's menu, brings the step back on the next visit, never in the middle of one. The pack itself stays stored either way, so `/play` and the Wordbook keep it. Because only the browser knows which screen `/` opens, the static page renders the bare grid and the browser fills in the step or the hub.

The difficulty and direction last picked on the minigame cards are kept in this browser too, so the hub's quick PLAY and a new versus room use them; a first visit gets Normal, base → target. They are settings, like the pack, so ADR 0008 still holds. Sound effects on or off is kept the same way (#86, ADR 0016).

This reverses the rejected option below: with three packs, and Versus and Study beside the solo game, the first choice is the language, and remembering it keeps returning players one screen from playing.

## Update: no REMEMBER MY LANGUAGE on the step (#134)

The language step no longer has the REMEMBER MY LANGUAGE tickbox: CONTINUE always remembers the language, so a reload goes straight to the hub. REMEMBER ON THIS DEVICE in the language picker's menu stays the one switch; turning it off brings the step back on the next visit. The hub no longer has quick PLAY, so the remembered difficulty and direction are read by the Single player area and a new versus room.

## Update: the logo opens the language step, no REMEMBER switch (#184)

The language chip is gone from the top bar. The language step is the one place to choose a language: the hub's logo links to it (`/language`, design round 29 option C) and it shows `< BACK` to the hub there. Choosing a language always remembers it, so REMEMBER ON THIS DEVICE is dropped and `/` goes to the hub whenever a pack is stored; the old `word-duel:remember-pack` value in a browser is ignored.

## Update: the pack is a cookie; pages render it in a Suspense hole (#247)

The chosen pack moves from `localStorage` to a `wd-pack` cookie (a year, `SameSite=Lax`, `HttpOnly`: the browser never reads it), written only by the server action `choosePack` in `src/server/packChoice.ts`. The language step's CONTINUE and a language page's PLAY call `enterHub`, which sets it and redirects to `/`; setting a cookie in an action re-renders the page in the new pack. CONTINUE on the pack already chosen goes back to `/` in the browser without calling the server, since setting the cookie would also empty the browser's router cache and load the hub again (#471). Each page keeps its static shell and renders the screen in a `<Suspense>` hole that reads the cookie (`InChosenPack`, or `/`'s own hole, which picks the language step or the hub on the server and works out the hub's daily card in a `"use cache"` function keyed by pack and day). The fallback is the empty dark grid, never a screen in the wrong language. So every page arrives in the player's language, with nothing hidden until hydration: the pre-paint script, the hidden-page attributes, `?pack=` on PLAY's link and the Wordbook's redirect to its pack are gone, and the pack is no longer in the Wordbook's URL.

A browser with a pack in the old `word-duel:pack` storage key and no cookie gets it copied to the cookie on its first load (`PackMigration`), and the key is removed, so nobody is asked to pick again. The cookie is a preference the player asked for, so it is strictly necessary and needs no banner; the Privacy Policy says guests now get it. It is still a setting, not progress: ADR 0008 holds.

## Update: done lessons are not a setting (#1480)

Done word lessons were kept per browser like the settings here (#1299). They are progress, and now belong to the account: ADR 0042. The chosen language and the settings, the word level, the difficulties and having had the level check among them, stay on the device.

## Considered options

- **The pack in the URL** (`/es/play`). Rejected in #247: every link would carry it, and a shared link would switch the friend's language.
- **Keep the pack in `localStorage` and hide the page until hydration.** Replaced in #247: a returning player waited on the JavaScript for every page, and the workarounds touched every screen.
- **Store the choice on the account.** Deferred: it would need a schema change and only helps players on several devices; the browser setting covers everyone, guests included.
- **A language step before the title screen.** Rejected at first: one more screen before playing, for a choice most players make once. Adopted in #71 with REMEMBER on by default (see the update above).
- **Show a minigame's card with a "coming soon" note.** Rejected: an unplayable card on the title screen is noise.
- **Require accents.** Rejected: most learners type on keyboards without them, and the reveal teaches the accented form anyway.
