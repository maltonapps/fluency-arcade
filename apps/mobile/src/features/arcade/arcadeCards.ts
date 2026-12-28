import { isSpoken } from "@fluency-arcade/core/features/arcade/arcadeGames";
import { padScore } from "@fluency-arcade/core/game/duel";
import type { Difficulty } from "@fluency-arcade/core/game/types";

import type { Translator } from "../../game/minigames/minigameName.ts";
import {
  type AppArcadeGame,
  isMinigameId,
  type MobileMinigameId,
} from "../../game/minigames/mobileMinigames.ts";

/** Where a game's ARCADE card goes: the minigame's ready screen, or the own route of a game that isn't one (a Wordbies, Red pen or Road signs run). */
export const arcadeRoute = (
  game: AppArcadeGame,
):
  | `/play/${Extract<AppArcadeGame, MobileMinigameId>}`
  | `/${Exclude<AppArcadeGame, MobileMinigameId>}` =>
  isMinigameId(game) ? `/play/${game}` : `/${game}`;

/** A card's BEST plate: an account's best as four digits, Typing race's as its words per minute. */
export const bestPlate = (
  game: AppArcadeGame,
  best: number,
): { score: string; wpm: boolean } => {
  const wpm = game === "typing-race";

  return { score: wpm ? String(best) : padScore(best), wpm };
};

/** A card's name and line: the web's. */
export function cardText(
  t: Translator,
  game: AppArcadeGame,
): [name: string, line: string] {
  switch (game) {
    case "wordbies":
      return [t("wordbies.name"), t("arcadePage.lines.wordbies")];
    case "typing-race":
      return [t("modes.typing-race"), t("arcadePage.lines.typing-race")];
    case "listening":
      return [t("modes.listening"), t("arcadePage.lines.listening")];
    case "numbers":
      return [t("modes.numbers"), t("arcadePage.lines.numbers")];
    case "red-pen":
      return [t("redPen.title"), t("arcadePage.lines.red-pen")];
    case "road-signs":
      return [t("roadSigns.title"), t("arcadePage.lines.road-signs")];
  }
}

/**
 * What a screen reader says for a game's tile: its name and line, why it is
 * dimmed (`note`), then what the tile shows (#1331).
 */
export function tileLabel(
  t: Translator,
  game: AppArcadeGame,
  {
    difficulty,
    best,
    note,
  }: {
    difficulty: Difficulty;
    best: number | undefined;
    note: string | null;
  },
): string {
  const [name, line] = cardText(t, game);
  const unit = game === "typing-race" ? ` ${t("arcadePage.bestUnit")}` : "";

  return [
    `${name}.`,
    line,
    note,
    `${t(`difficulty.names.${difficulty}`)}.`,
    note == null &&
      best !== undefined &&
      `${t("arcadePage.best")} ${best}${unit}.`,
    isSpoken(game) && `${t("arcadePage.needsSound")}.`,
  ]
    .filter(Boolean)
    .join(" ");
}
