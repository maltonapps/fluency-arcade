import {
  gameSaver,
  type GameToSave,
  type SaveAction,
} from "@fluency-arcade/core/features/duel/gameSave";
import type { StoryDifficulty } from "@fluency-arcade/core/features/story/storyRounds";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { type DuelMeta, duelToSave, storyToSave } from "./accountSaves";

/**
 * Saves the account's solo game (a duel, or a Typing race, Wordbies,
 * Red pen or Road signs run) once, at game over or when the player leaves
 * it mid-game (ADR 0008), as `toSave` makes it (`duelToSave`, `raceToSave`,
 * `wordbiesToSave` or `runToSave`). A game with nothing to keep (`played` false: no round, nor
 * a best to offer) saves nothing. Each step of the save goes to `onStep`, the
 * game's reducer, which keeps what game over says of it.
 */
export function useSaveGame(
  game: { startedAt: number; played: boolean; over: boolean },
  toSave: (queryClient: QueryClient, endedAt: number) => GameToSave,
  onStep: (action: SaveAction) => void,
): {
  /** Saves the game as leaving it does, for BACK to its ready screen (#1175). */
  leave: () => void;
  /** Game over's TRY AGAIN: sends the game again when it wasn't saved. */
  retry: () => void;
} {
  const queryClient = useQueryClient();
  const [saver] = useState(() => gameSaver(onStep));
  // The game last sent, by when it started: game over and leaving send it once.
  const sent = useRef<number | null>(null);

  const leave = () => {
    const unsent = sent.current !== game.startedAt;

    if (!game.played || !unsent) {
      return;
    }

    sent.current = game.startedAt;
    void saver.save(toSave(queryClient, performance.now()));
  };
  const send = useEffectEvent(leave);

  useEffect(() => {
    if (game.over) {
      send();
    }
  }, [game.over]);

  // Leaving mid-game (BACK) unmounts it; a closed app loses it.
  useEffect(() => () => send(), []);

  return { leave, retry: () => void saver.retry() };
}

/** A solo duel as `useSaveGame` reads it. */
const duelGame = (state: DuelState) => ({
  startedAt: state.startedAt,
  played: state.rounds.length > 0,
  over: state.phase === "gameOver",
});

/** `useSaveGame` for a solo duel, a daily challenge's included. */
export const useSaveDuel = (
  meta: DuelMeta,
  state: DuelState,
  onStep: (action: SaveAction) => void,
) =>
  useSaveGame(
    duelGame(state),
    (queryClient, endedAt) => duelToSave(queryClient, meta, state, endedAt),
    onStep,
  );

/** `useSaveGame` for a story game of a scene at a difficulty. */
export const useSaveStory = (
  meta: { packId: string; sceneId: string; difficulty: StoryDifficulty },
  state: DuelState,
  onStep: (action: SaveAction) => void,
) =>
  useSaveGame(
    duelGame(state),
    (queryClient, endedAt) => storyToSave(queryClient, meta, state, endedAt),
    onStep,
  );
