import type { ArcadeGame } from "@fluency-arcade/core/features/arcade/arcadeGames";
import { gapGuardRules } from "@fluency-arcade/core/game/minigames/gap-guard/gapGuardRounds";
import { danceOffRules } from "@fluency-arcade/core/game/minigames/listening/danceOffRounds";
import { matchingPairsRules } from "@fluency-arcade/core/game/minigames/matching-pairs/matchingPairsRounds";
import { multipleChoiceRules } from "@fluency-arcade/core/game/minigames/multiple-choice/multipleChoiceRounds";
import { sentenceBuildingRules } from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import { HAS_CONTENT } from "@fluency-arcade/core/game/minigames/shared/content";
import { wordStrikeRules } from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
import type { RoundRules } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

/** The minigames the mobile app plays so far, in the web app's registry order. */
export const MINIGAME_IDS = [
  "word-strike",
  "gap-guard",
  "multiple-choice",
  "sentence-building",
  "matching-pairs",
  "typing-race",
  "listening",
  "numbers",
] as const;

export type MobileMinigameId = (typeof MINIGAME_IDS)[number];

/** The minigames played as a duel on the shared board; Typing race runs its own screen, Ticket office its scene. */
export type MobileRoundMinigameId = Exclude<
  MobileMinigameId,
  "typing-race" | "numbers"
>;

/** Each round minigame's rules, all from core: the app only draws them. */
export const MINIGAME_RULES: Record<MobileRoundMinigameId, RoundRules> = {
  "word-strike": wordStrikeRules,
  "gap-guard": gapGuardRules,
  "multiple-choice": multipleChoiceRules,
  "sentence-building": sentenceBuildingRules,
  "matching-pairs": matchingPairsRules,
  listening: danceOffRules,
};

export const isMinigameId = (id: unknown): id is MobileMinigameId =>
  MINIGAME_IDS.some((known) => known === id);

/** The minigames whose prompts the device's voice says. */
const SPOKEN: readonly MobileMinigameId[] = ["listening", "numbers"];

/**
 * The minigames the pack has content for: a duel or an ARCADE card opens only these.
 * Listening and Ticket office also need a voice on the device that `speaks` the language.
 */
export const minigamesFor = (
  pack: LanguagePack,
  speaks: boolean,
): MobileMinigameId[] =>
  MINIGAME_IDS.filter(
    (id) => HAS_CONTENT[id](pack) && (!SPOKEN.includes(id) || speaks),
  );

/** The arcade games the app has, in the ARCADE list's order (#823). */
export const APP_ARCADE_GAMES = [
  "wordbies",
  "typing-race",
  "listening",
  "numbers",
  "red-pen",
  "road-signs",
] as const satisfies readonly ArcadeGame[];

export type AppArcadeGame = (typeof APP_ARCADE_GAMES)[number];

/**
 * Whether a game's ARCADE card is dimmed, opening nothing: Listening or
 * Ticket office with no voice on the device that `speaks` the language, or a minigame the
 * pack has nothing for. A game that isn't a minigame (Wordbies, Red pen, Road signs)
 * plays any pack.
 */
export const arcadeCardOff = (
  game: AppArcadeGame,
  pack: LanguagePack,
  speaks: boolean,
): boolean => isMinigameId(game) && !minigamesFor(pack, speaks).includes(game);
