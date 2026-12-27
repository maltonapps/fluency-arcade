import type { SoundName } from "@fluency-arcade/core/features/sound/soundBank";
import { useEffect, useEffectEvent, useRef } from "react";

import { useLoadSounds } from "./useLoadSounds";
import { usePlaySound } from "./usePlaySound";

/** A game's sound effects: which play as what it shows (`V`) changes, and every one that can. */
export interface GameSounds<V> {
  pick: (prev: V | null, next: V) => SoundName[];
  names: readonly SoundName[];
}

/** Whether two views show the same thing: every field the same value. */
const sameView = <V extends object>(a: V | null, b: V) =>
  a !== null &&
  (Object.keys(b) as (keyof V)[]).every((key) => Object.is(a[key], b[key]));

/**
 * Plays a game's sound effects (ADR 0016): each change in what the game
 * shows plays the sounds `pick` chooses for it (core's `duelSounds`, or an
 * arcade game's own, as Ticket office's), once. All of them (`names`) load
 * as the game opens. A side effect at the screen,
 * so the reducer and the controllers' timing stay as they are.
 */
export function useDuelSounds<V extends object>(
  view: V,
  { pick, names }: GameSounds<V>,
) {
  const prev = useRef<V | null>(null);
  const playSound = usePlaySound();
  const play = useEffectEvent(playSound);
  const choose = useEffectEvent(pick);

  useLoadSounds(names);

  // No dependency list: the view is a new object each render, so it is compared field by field here.
  useEffect(() => {
    if (sameView(prev.current, view)) {
      return;
    }

    for (const sound of choose(prev.current, view)) {
      play(sound);
    }

    prev.current = view;
  });
}
