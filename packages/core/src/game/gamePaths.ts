import {
  LETTER_SOUP_ID,
  RED_PEN_ID,
  ROAD_SIGNS_ID,
  WORDBIES_ID,
} from "../config/game.ts";
import type { MinigameId } from "./minigames/shared/ids.ts";

/**
 * Each game's slug in its address, `/arcade/<slug>` (#894): its English
 * name, so an address never shows an internal id. The ids stay as they
 * are, as best scores and word history are kept under them.
 */
export const GAME_SLUGS = {
  [WORDBIES_ID]: "wordbies",
  "word-strike": "word-strike",
  "gap-guard": "gap-guard",
  "multiple-choice": "multiple-choice",
  "matching-pairs": "matching-pairs",
  "sentence-building": "sentence-building",
  "typing-race": "avalanche-run",
  listening: "dance-off",
  numbers: "ticket-office",
  [LETTER_SOUP_ID]: "letter-soup",
  [RED_PEN_ID]: "red-pen",
  [ROAD_SIGNS_ID]: "road-signs",
} as const satisfies Record<
  | typeof WORDBIES_ID
  | typeof LETTER_SOUP_ID
  | typeof RED_PEN_ID
  | typeof ROAD_SIGNS_ID
  | MinigameId,
  string
>;

/** A game with an address of its own: Wordbies, Letter soup, Red pen, Road signs or a minigame. */
export type GameId = keyof typeof GAME_SLUGS;

/** Where a game opens, at its ready screen. */
export const gameHref = (game: GameId): `/arcade/${string}` =>
  `/arcade/${GAME_SLUGS[game]}`;

/** Avalanche run's address parameter for a grammar point chosen on a Learn page (#1031): a grammar item's id, never stored. */
export const GRAMMAR_PARAM = "grammar";

/** Whether a value names a game by its id. */
export const isGameId = (id: string): id is GameId =>
  Object.hasOwn(GAME_SLUGS, id);

/** The game a slug names; undefined for an unknown one. */
export const gameOfSlug = (slug: string): GameId | undefined =>
  Object.keys(GAME_SLUGS)
    .filter(isGameId)
    .find((game) => GAME_SLUGS[game] === slug);
