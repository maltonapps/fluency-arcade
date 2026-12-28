import { dailyDraw } from "@fluency-arcade/core/features/daily/dailySet";
import {
  startStoryDraw,
  type StoryDifficulty,
} from "@fluency-arcade/core/features/story/storyRounds";
import { trainingDraw } from "@fluency-arcade/core/features/training/trainingDraw";
import { keepOnly } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { answered } from "@fluency-arcade/core/game/answer";
import {
  afterRounds,
  dealtFuse,
  duelReducer,
} from "@fluency-arcade/core/game/duel";
import type {
  MinigameOptions,
  RoundDraw,
  RoundRules,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack, Scene } from "@fluency-arcade/core/packs/types";
import { useEffect, useEffectEvent, useReducer, useRef } from "react";

import {
  type SoloDuelSounds,
  useSoloDuelSounds,
} from "@/features/sound/useSoloDuelSounds";

import { openSoloDuel } from "./openSoloDuel";
import { useRoundClock } from "./useRoundClock";

/**
 * A solo duel: wires core's pure reducer to this device's round clock
 * (`useRoundClock`), and plays its sound effects. Every rule is core's.
 * `best` is the account's best score in this minigame, null until it loads
 * (and for a practice duel). `daily` makes it the daily challenge: the set of that UTC
 * day, in order, ending after its last item. `practice` makes it a practice
 * duel of exactly those items (a study deck's), any tier, keeping no best
 * score: all of them the first time, then on START AGAIN those not answered
 * right since, until every one has been, then all again (as the web's).
 * `account` is what the account's duel reads, each
 * undefined until (or unless) it is read: `due`, the due
 * items the draw works in early (ADR 0027), and `missed`, the items last
 * missed, which a right answer turns into a comeback. `story` makes it a
 * story game (#594): the scene's YOU lines in order, one round each at the
 * difficulty, ending after the last or out of hearts. `training` makes it a
 * daily training's set (#1463): each of those items asked once, with no
 * hearts, ending after the last. `sounds` is its
 * sound effects: a duel's, unless an arcade game has its own (Ticket
 * office's).
 */
export function useSoloDuel(
  pack: LanguagePack,
  rules: RoundRules,
  opts: MinigameOptions,
  best: number | null,
  {
    daily = null,
    practice = null,
    account = {},
    story = null,
    training = null,
    sounds,
  }: {
    daily?: { day: string } | null;
    practice?: readonly string[] | null;
    account?: { due?: readonly string[]; missed?: readonly string[] };
    story?: { scene: Scene; difficulty: StoryDifficulty } | null;
    training?: readonly string[] | null;
    sounds?: SoloDuelSounds;
  } = {},
) {
  const { due, missed } = account;
  // Opens on the ready screen; START runs the countdown, then the first round.
  const [state, dispatch] = useReducer(duelReducer, undefined, () =>
    openSoloDuel(pack, rules, opts, {
      practice: practice != null,
      daily,
      story,
      training,
    }),
  );
  // A practice duel's items not answered right yet, as of the last START.
  const leftRef = useRef<readonly string[]>(practice ?? []);
  // The duel's draw order; each duel, START AGAIN included, starts a fresh one.
  const drawRef = useRef<RoundDraw | null>(null);

  // The account's best, once read: the reducer marks a new best against it.
  useEffect(() => {
    dispatch({ type: "loadBest", best });
  }, [best]);

  // Due items read after the first round are worked in from then on.
  useEffect(() => {
    if (due?.length) {
      drawRef.current?.workIn(due);
    }
  }, [due]);

  /**
   * The items last missed, once read (again after a saved duel): the reducer
   * scores comebacks against them. A re-read that lands mid-duel is older
   * than the reducer's own list, which already counts this duel's comebacks,
   * so it waits for game over, when the duel's save reads them again.
   */
  const loadMissed = useEffectEvent((itemIds: readonly string[]) => {
    const between = state.phase === "idle" || state.phase === "gameOver";

    if (between || state.lastMissed === null) {
      dispatch({ type: "loadLastMissed", itemIds: [...itemIds] });
    }
  });

  useEffect(() => {
    if (missed) {
      loadMissed(missed);
    }
  }, [missed]);

  /** A practice duel's draw: its items still missed, or all of them again. */
  const practiceDraw = (items: readonly string[]) => {
    const left = keepOnly(items, leftRef.current);

    return rules.startPracticeDraw?.(pack, opts, left.length ? left : items);
  };

  /** A duel of the whole pool's draw, with the due items worked in early. */
  const poolDraw = () => {
    const draw = rules.startDraw(pack, opts);

    if (due?.length) {
      draw.workIn(due);
    }

    return draw;
  };

  // GO: a fresh draw order and the first round.
  const begin = () => {
    const draw = story
      ? startStoryDraw(pack, story.scene, story.difficulty)
      : daily
        ? dailyDraw(pack, daily.day)
        : training
          ? trainingDraw(pack, rules, opts, training)
          : ((practice && practiceDraw(practice)) ?? poolDraw());

    drawRef.current = draw;
    dispatch({ type: "start", round: draw.next(), at: performance.now() });
  };

  const advance = () => {
    const draw = drawRef.current;

    if (!draw) {
      return;
    }

    const last = state.rounds.at(-1);

    // Matching pairs locks a right pair in, and ends a board whose fuse ran out.
    if (last) {
      draw.settle?.(last.round, last.reason);
    }

    dispatch({ type: "next", round: draw.next(), at: performance.now() });
  };

  const fuseLit = useRoundClock({ state, dispatch, begin, advance });

  useSoloDuelSounds(state, fuseLit, sounds);

  /** START on the ready screen, or START AGAIN after game over. */
  const start = () => {
    leftRef.current = afterRounds(leftRef.current, state.rounds);
    dispatch({ type: "countdown" });
  };

  /** BACK to the ready screen (#1175); the screen sends the duel first, as leaving does. */
  const ready = () => dispatch({ type: "ready" });

  /** `itemId` is the item the answer is for, when the player chose it (Matching pairs). */
  const submit = (answer: string, itemId?: string) =>
    dispatch(answered(pack, rules, state.round, answer, itemId));

  /** Listening: the round's word has been said once. */
  const spoken = () => dispatch({ type: "spoken" });

  // The duel keeps the sample it opened with, but the ready screen's chips
  // can change: until the first round it shows the sample and the time that
  // round will have for the settings as they are now (Dance-off's answers
  // and beat, #1251; Ticket office's answer row, #1248).
  const waiting =
    story == null && (state.phase === "idle" || state.phase === "countdown");
  const sample = waiting ? rules.sampleRound(pack, opts) : null;
  const shown = sample
    ? { ...state, round: sample, fuseMs: dealtFuse(rules.id, 1, sample) }
    : state;

  return {
    state: shown,
    fuseLit,
    start,
    ready,
    submit,
    spoken,
    /** Takes each step of the duel's save (`useSaveDuel`). */
    onSaveStep: dispatch,
  };
}
