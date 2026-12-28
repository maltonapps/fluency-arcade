import { DEFAULT_DIFFICULTY } from "@fluency-arcade/core/config/game";
import {
  setResult,
  type TrainingGame as SetGame,
  type TrainingSet,
} from "@fluency-arcade/core/features/training/training";
import { trainingRounds } from "@fluency-arcade/core/features/training/trainingDraw";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useEffect, useEffectEvent } from "react";

import { gapGuard } from "@/game/minigames/gap-guard/GapGuard";
import { matchingPairs } from "@/game/minigames/matching-pairs/MatchingPairs";
import { multipleChoice } from "@/game/minigames/multiple-choice/MultipleChoice";
import { wordStrike } from "@/game/minigames/word-strike/WordStrike";
import type { Minigame } from "@/game/types";
import { useDuel } from "@/game/useDuel";

import { useKeyboardTip } from "../duel/useKeyboardTip";

const MINIGAME_OF: Record<SetGame, Minigame> = {
  "multiple-choice": multipleChoice,
  "matching-pairs": matchingPairs,
  "gap-guard": gapGuard,
  "word-strike": wordStrike,
};

/** A training's set to play. */
export type PlayedSet = {
  pack: LanguagePack;
  /** The training's UTC day. */
  day: string;
  /** The set's place in the training. */
  place: number;
  set: TrainingSet;
  /** Hands on the words right, once the set's answers are saved. */
  onDone: (right: string[]) => void;
};

/** The duel that plays a training's set: it counts down at once, and tells `onDone` once its answers are saved. */
export function useTrainingSet({ pack, day, place, set, onDone }: PlayedSet) {
  const minigame = MINIGAME_OF[set.game];
  const { start, ...duel } = useDuel(
    pack,
    minigame,
    {
      direction: set.direction ?? "toTarget",
      difficulty: DEFAULT_DIFFICULTY,
    },
    null,
    null,
    null,
    null,
    { day, set: place, itemIds: set.itemIds },
  );
  const tip = useKeyboardTip(minigame, duel.state.round.answerLang, start);

  // START was pressed on the training's screen: each set counts down at once.
  const begin = useEffectEvent(() => tip.onStart());

  useEffect(() => {
    begin();
  }, []);

  const { phase, save, rounds } = duel.state;
  const saved = phase === "gameOver" && save === "done";
  const finish = useEffectEvent(() => {
    const { game, direction } = set;

    onDone(
      setResult(set, {
        game,
        direction,
        rounds: trainingRounds(rounds),
      }) ?? [],
    );
  });

  useEffect(() => {
    if (saved) {
      finish();
    }
  }, [saved]);

  return { ...duel, minigame, tip };
}
