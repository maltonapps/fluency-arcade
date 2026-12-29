import { nextTile } from "@fluency-arcade/core/game/minigames/sentence-building/nextTile";
import { builtSentence } from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import type { Round } from "@fluency-arcade/core/game/types";
import { type ComponentRef, useRef, useState } from "react";
import type { View } from "react-native";

import { useKey } from "@/lib/useKey";
import { useWide } from "@/lib/WideScreen";

import { useMovedFocus } from "./useMovedFocus";

type Control = ComponentRef<typeof View> | null;

/**
 * One round's tiles: which are placed, and in what order. On a desktop, as on
 * the website, focus starts on the first tile, moves on to the next one left
 * (then CHECK) and follows a word taken back; Backspace takes the last word
 * back and Enter checks. The number keys are the word bank's (`WordBank`).
 */
export function useSentenceTiles(
  round: Round,
  live: boolean,
  onSubmit: (answer: string) => void,
) {
  const keyed = useWide() !== null && live;
  const count = round.options?.length ?? 0;
  /** Tile indices in the order the player placed them, and the one the focus goes to: CHECK when there is none. */
  const [{ placed, focus }, setOrder] = useState<{
    placed: readonly number[];
    focus: number | undefined;
  }>({ placed: [], focus: 0 });
  const tileRefs = useRef<Control[]>([]);
  const checkRef = useRef<Control>(null);
  const complete = placed.length === count;

  const place = (tile: number) => {
    const next = [...placed, tile];

    setOrder({ placed: next, focus: nextTile(count, next, tile) });
  };
  const takeBack = (tile: number) => {
    setOrder({ placed: placed.filter((p) => p !== tile), focus: tile });
  };
  const check = () => {
    onSubmit(builtSentence(round, placed));
  };

  useMovedFocus(
    () => (focus === undefined ? checkRef.current : tileRefs.current[focus]),
    placed,
    keyed,
  );
  useKey(
    "Backspace",
    () => {
      takeBack(placed[placed.length - 1]);
    },
    keyed && placed.length > 0,
  );
  useKey("Enter", check, keyed && complete);

  return { placed, complete, tileRefs, checkRef, place, takeBack, check };
}
