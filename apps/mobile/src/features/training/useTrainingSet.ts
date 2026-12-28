import { DEFAULT_DIFFICULTY } from "@fluency-arcade/core/config/game";
import {
  type PlacedSet,
  setResult,
} from "@fluency-arcade/core/features/training/training";
import { trainingRounds } from "@fluency-arcade/core/features/training/trainingDraw";
import { promptKindsOf } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useEffectEvent } from "react";

import { missedQuery } from "@/features/duel/duelReads";
import { useSaveDuel } from "@/features/duel/useSaveGame";
import { MINIGAME_RULES } from "@/game/minigames/mobileMinigames";
import { useSoloDuel } from "@/game/useSoloDuel";

/** A training's set to play. */
export type PlayedSet = {
  pack: LanguagePack;
  /** The training's UTC day. */
  day: string;
  set: PlacedSet;
  /** Hands on the words right, once the set's answers are saved. */
  onDone: (right: string[]) => void;
};

/** The duel that plays a training's set (the web's `useTrainingSet`): it counts down at once, and tells `onDone` once its answers are saved. */
export function useTrainingSet({ pack, day, set, onDone }: PlayedSet) {
  const packId = pack.meta.id;
  const { game, direction, itemIds, place } = set;
  const asked = direction ?? "toTarget";
  const { data: missed } = useQuery(
    missedQuery(packId, promptKindsOf(game, asked)),
  );
  const { start, onSaveStep, ...duel } = useSoloDuel(
    pack,
    MINIGAME_RULES[game],
    { direction: asked, difficulty: DEFAULT_DIFFICULTY },
    null,
    { training: itemIds, account: { missed } },
  );
  const { retry } = useSaveDuel(
    { packId, minigameId: game, direction, training: { day, set: place } },
    duel.state,
    onSaveStep,
  );

  // START was pressed on the training's screen: each set counts down at once.
  const begin = useEffectEvent(start);

  useEffect(() => {
    begin();
  }, []);

  const { phase, save, rounds } = duel.state;
  const saved = phase === "gameOver" && save === "done";
  const finish = useEffectEvent(() => {
    onDone(
      setResult(set, { game, direction, rounds: trainingRounds(rounds) }) ?? [],
    );
  });

  useEffect(() => {
    if (saved) {
      finish();
    }
  }, [saved]);

  return { ...duel, start, retry };
}
