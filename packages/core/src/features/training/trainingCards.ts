/** Daily training's start screen (#1436): each set's card. */
import { TRAINING } from "../../config/training.ts";
import {
  type LangText,
  langText,
  mainMeaning,
  targetText,
} from "../../game/types.ts";
import { findItem } from "../../packs/index.ts";
import type { LanguagePack } from "../../packs/types.ts";
import { rightAtLast, type TrainingSet } from "./training.ts";

/** The first of some words and how many more there are. */
export type FirstWords = { words: LangText[]; more: number };

/** A set as its card shows it. */
export type TrainingCard = Pick<TrainingSet, "reason" | "game"> & FirstWords;

/** The first of these words, in the language the player reads them in: the target one, or its meaning. */
function firstWords(
  pack: LanguagePack,
  itemIds: readonly string[],
  side: "target" | "base",
): FirstWords {
  const { target, base } = pack.meta;

  const words = itemIds.flatMap((id) => {
    const item = findItem(pack, id);

    if (!item) {
      return [];
    }

    return [
      side === "base"
        ? langText(base, mainMeaning(item))
        : targetText(target, item),
    ];
  });

  return {
    words: words.slice(0, TRAINING.cardWords),
    more: Math.max(0, words.length - TRAINING.cardWords),
  };
}

/** RIGHT AT LAST's words, in the target language. */
export const rightAtLastWords = (
  pack: LanguagePack,
  sets: readonly TrainingSet[],
): FirstWords => firstWords(pack, rightAtLast(sets), "target");

/** A set's words as its game shows them: into the target language that is their meaning. */
export function trainingCard(
  pack: LanguagePack,
  { reason, game, direction, itemIds }: TrainingSet,
): TrainingCard {
  return {
    reason,
    game,
    ...firstWords(pack, itemIds, direction === "toTarget" ? "base" : "target"),
  };
}
