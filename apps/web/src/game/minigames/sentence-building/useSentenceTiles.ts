import { nextTile } from "@fluency-arcade/core/game/minigames/sentence-building/nextTile";
import { builtSentence } from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import type { Round } from "@fluency-arcade/core/game/types";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { numberKey } from "@fluency-arcade/web-ui/lib/keys.ts";

/**
 * One round's tiles: which are placed, in what order, and where focus goes.
 * Focus starts on the first tile, moves on to the next unplaced one (then
 * CHECK), and follows a word taken back. The number keys place the word bank's
 * tiles by position, Enter checks and Backspace takes the last word back; on
 * a button, Enter and Space are its own.
 */
export function useSentenceTiles(
  round: Round,
  live: boolean,
  onSubmit: (answer: string) => void,
) {
  const tiles = round.options ?? [];
  /** Tile indices in the order the player placed them. */
  const [placed, setPlaced] = useState<number[]>([]);
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const checkRef = useRef<HTMLButtonElement>(null);
  const complete = placed.length === tiles.length;

  /** Places the new order and then focuses the tile at `focus`, or CHECK when there is none. */
  const move = (next: number[], focus: number | undefined) => {
    flushSync(() => setPlaced(next));
    (focus === undefined ? checkRef.current : tileRefs.current[focus])?.focus();
  };
  const place = (i: number) => {
    if (!live || placed.includes(i)) {
      return;
    }

    const next = [...placed, i];

    move(next, nextTile(tiles.length, next, i));
  };
  const takeBack = (i: number) => {
    if (live) {
      move(
        placed.filter((p) => p !== i),
        i,
      );
    }
  };
  const check = () => {
    if (live && complete) {
      onSubmit(builtSentence(round, placed));
    }
  };

  useEffect(() => {
    tileRefs.current[0]?.focus({ preventScroll: true });
  }, []);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (!live || e.repeat) {
      return;
    }

    const last = placed.at(-1);
    const bank = [...tiles.keys()].filter((j) => !placed.includes(j));
    const n = numberKey(e, bank.length);

    if (n !== undefined) {
      e.preventDefault();
      place(bank[n - 1]);
    } else if (e.key === "Backspace" && last !== undefined) {
      e.preventDefault();
      takeBack(last);
    } else if (
      e.key === "Enter" &&
      !(e.target instanceof HTMLElement && e.target.closest("button"))
    ) {
      e.preventDefault();
      check();
    }
  });

  useEffect(() => {
    const listen = (e: KeyboardEvent) => onKey(e);

    window.addEventListener("keydown", listen);

    return () => window.removeEventListener("keydown", listen);
  }, []);

  return { placed, complete, tileRefs, checkRef, place, takeBack, check };
}
