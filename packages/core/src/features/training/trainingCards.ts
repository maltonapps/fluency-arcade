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
import type { TrainingSet } from "./training.ts";

/** A set as its card shows it: the first of its words and how many more it asks. */
export type TrainingCard = Pick<TrainingSet, "reason" | "game"> & {
  words: LangText[];
  more: number;
};

/** Words by what the game shows of them: into the target language that is their meaning. */
export function trainingCard(
  pack: LanguagePack,
  { reason, game, direction, itemIds }: TrainingSet,
): TrainingCard {
  const { target, base } = pack.meta;
  const words = itemIds.flatMap((id) => {
    const item = findItem(pack, id);

    if (!item) {
      return [];
    }

    return [
      direction === "toTarget"
        ? langText(base, mainMeaning(item))
        : targetText(target, item),
    ];
  });

  return {
    reason,
    game,
    words: words.slice(0, TRAINING.cardWords),
    more: Math.max(0, words.length - TRAINING.cardWords),
  };
}
