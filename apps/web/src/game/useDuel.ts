import {
  dailyDraw,
  dailyItems,
} from "@fluency-arcade/core/features/daily/dailySet";
import { duelRecordOf } from "@fluency-arcade/core/features/duel/duelRecord";
import { youLines } from "@fluency-arcade/core/features/story/scenes";
import { storyRecordOf } from "@fluency-arcade/core/features/story/storyRecord";
import {
  startStoryDraw,
  type StoryDifficulty,
  storyRound,
} from "@fluency-arcade/core/features/story/storyRounds";
import { trainingDraw } from "@fluency-arcade/core/features/training/trainingDraw";
import { keepOnly } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { answered } from "@fluency-arcade/core/game/answer";
import {
  dealtFuse,
  duelReducer,
  initialDuel,
} from "@fluency-arcade/core/game/duel";
import {
  type DueCard,
  dueIdsOf,
} from "@fluency-arcade/core/game/fsrs/dueCards";
import {
  keepsHistory,
  promptKindsOf,
} from "@fluency-arcade/core/game/minigames/shared/ids";
import type {
  MinigameOptions,
  RoundDraw,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack, Scene } from "@fluency-arcade/core/packs/types";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";

import {
  loadDueOrOffline,
  loadMissedOrOffline,
  newDuelId,
} from "@/features/duel/history";
import { useGameSave } from "@/features/duel/useGameSave";
import { WORDBOOK_KEY } from "@/features/wordbook/wordbookQuery";
import { WORD_STATS_KEY } from "@/features/wordbook/wordStats";

import type { Minigame } from "./types";
import { useRoundClock } from "./useRoundClock";

/** The day's set a daily challenge asks (`dailyItems`). */
export interface DailyRun {
  day: string;
}

/** The scene a story game plays (#594), at one of story mode's difficulties. */
export interface StoryRun {
  scene: Scene;
  difficulty: StoryDifficulty;
}

/** The set of a daily training a duel plays (#1436): the training's UTC day, the set's place in it and its words. */
export interface TrainingRun {
  day: string;
  set: number;
  itemIds: string[];
}

/**
 * Solo duel controller: wires the pure reducer to timers, the CPU rival, best
 * scores and word history (accounts only).
 *
 * A practice duel (accounts only) deals only the items in `practice` (the
 * missed items, read with the page so they are there before START, or
 * a study deck's items), any tier, and keeps
 * no best score; its rounds still go into word history.
 *
 * A daily challenge (accounts only) asks the day's fixed set in order and ends
 * after the last item; it keeps no best score either, and its rounds go into
 * word history.
 *
 * A story game (#594) plays its scene's YOU lines in order, as the minigame
 * that `minigame` names, and ends after the last or out of hearts; it keeps
 * no best score, and is kept as a story duel of its scene (accounts only).
 *
 * A training's set (#1436, accounts only) asks each of its words once, with
 * no hearts, and ends after the last; it keeps no best score, and its rounds
 * go into word history and finish the set.
 */
export function useDuel(
  pack: LanguagePack,
  minigame: Minigame,
  opts: MinigameOptions,
  /** The account's best in this pack and minigame, as the page read it; null for a guest, and for a duel that keeps none. */
  best: number | null,
  practice: readonly string[] | null = null,
  daily: DailyRun | null = null,
  story: StoryRun | null = null,
  training: TrainingRun | null = null,
) {
  const practising = practice != null;
  // None of these keeps a best score.
  const noBest =
    practising || daily != null || story != null || training != null;
  // Opens on the ready screen; START runs the countdown, then the first round.
  const [state, dispatch] = useReducer(duelReducer, undefined, () => ({
    ...initialDuel(
      story
        ? storyRound(pack, story.scene, 0, story.difficulty)
        : minigame.sampleRound(pack, opts),
      {
        practice: practising,
        dailyTotal: daily && dailyItems(pack, daily.day).length,
        storyLines: story && youLines(story.scene).length,
        training: training?.itemIds,
        minigame: minigame.id,
      },
    ),
    best,
  }));
  const { save, retry } = useGameSave(dispatch);
  // Whether this duel's send to word history has finished (also true for a guest, which sends nothing).
  const [settled, setSettled] = useState(false);

  // The duel's draw order; each duel, play again included, starts a fresh one.
  const drawRef = useRef<RoundDraw | null>(null);
  // Whether a practice duel has dealt yet: its first deal is every practice item.
  const practisedRef = useRef(false);
  // The missed list as loaded, until the reducer's copy is in state.
  const loadedMissedRef = useRef<string[] | null>(null);
  // The account's due items in this duel's prompt kinds, most at risk first:
  // the draw works them in early (ADR 0027). Null for a guest.
  const dueRef = useRef<string[] | null>(null);
  const { direction, answerBy } = opts;
  // Numbers keeps no word history: no due or missed items, and only its best is sent.
  const keeps = keepsHistory(minigame.id);
  const drawsDue = !noBest && keeps;

  /** Keeps the due items read, and works them into the draw under way. */
  const workInDue = (cards: DueCard[] | null) => {
    const ids =
      cards && dueIdsOf(cards, promptKindsOf(minigame.id, direction, answerBy));

    dueRef.current = ids;

    if (ids?.length) {
      drawRef.current?.workIn(ids);
    }
  };
  const workInDueFromEffect = useEffectEvent(workInDue);

  // If the due cards arrive after the first round, the draw works them in from then on.
  useEffect(() => {
    if (!drawsDue) {
      return;
    }

    let live = true;
    const load = async () => {
      const cards = await loadDueOrOffline(pack.meta.id);

      // Offline (undefined): a plain shuffle this time.
      if (live && cards !== undefined) {
        workInDueFromEffect(cards);
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [pack.meta.id, minigame, direction, answerBy, drawsDue]);

  // Items last missed in this prompt kind, for comebacks (accounts only).
  // Play again carries the list on from the duel's rounds instead of reloading.
  useEffect(() => {
    if (!keeps) {
      return;
    }

    let live = true;
    // A minigame that picks its direction per round works in what was missed either way.
    const load = async () => {
      const lists = await loadMissedOrOffline(
        pack.meta.id,
        promptKindsOf(minigame.id, direction, answerBy),
      );

      // Offline (undefined): no comebacks this time.
      if (!live || lists === undefined) {
        return;
      }

      const itemIds = lists ? [...new Set(Object.values(lists).flat())] : null;

      loadedMissedRef.current = itemIds;
      dispatch({ type: "loadLastMissed", itemIds });
    };

    void load();

    return () => {
      live = false;
    };
  }, [pack.meta.id, minigame, direction, answerBy, keeps]);

  // Word history: each duel is sent once, at game over or when the player
  // leaves it (ADR 0008). The id is set when the first prompt shows and
  // cleared once sent.
  const queryClient = useQueryClient();
  const duelIdRef = useRef<string | null>(null);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  /** Sends the duel; `toReady` when BACK keeps the screen for the next duel (#1175). */
  const send = (toReady = false) => {
    const id = duelIdRef.current;

    if (!id) {
      return;
    }

    duelIdRef.current = null;
    const now = performance.now();
    const duel = stateRef.current;
    const over = duel.phase === "gameOver";
    const packId = pack.meta.id;
    const record = story
      ? storyRecordOf(
          id,
          { packId, sceneId: story.scene.id, difficulty: story.difficulty },
          duel,
          now,
        )
      : duelRecordOf(
          id,
          {
            packId,
            minigameId: minigame.id,
            direction: minigame.usesDirection ? opts.direction : null,
            daily: daily ?? undefined,
            training: training
              ? { day: training.day, set: training.set }
              : undefined,
            answerBy: opts.answerBy,
          },
          duel,
          now,
        );

    save({
      startedAt: duel.startedAt,
      record: keeps ? record : null,
      // Every finished solo score is offered; it is sent if it may be a new best.
      best:
        over && !noBest
          ? { packId, minigameId: minigame.id, score: duel.score }
          : null,
      after: async () => {
        // Tells a daily challenge's game over that its streak is in.
        setSettled(true);

        // Play again draws from the due cards as this duel left them.
        if ((over || toReady) && drawsDue) {
          const cards = await loadDueOrOffline(packId);

          if (cards !== undefined) {
            workInDue(cards);
          }
        }

        // The Wordbook's open rows ask the round log again for this duel's
        // answers, and the next word mix reads the Wordbook as it now stands.
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: [WORD_STATS_KEY] }),
          queryClient.invalidateQueries({ queryKey: [WORDBOOK_KEY] }),
        ]);
      },
    });
  };
  const sendFromEffect = useEffectEvent(send);

  useEffect(() => {
    if (state.phase === "gameOver") {
      sendFromEffect();
    }
  }, [state.phase]);

  // Leaving mid-duel (MENU) unmounts the duel; a closed tab loses it.
  useEffect(() => () => sendFromEffect(), []);

  /**
   * A fresh draw order for a new duel, with the due items worked in early. A
   * practice duel deals only its items, all of them the first time (FOCUS
   * TODAY's include LEARNING items never missed); play again leaves out those
   * answered right since, until every one has been, then deals them all again.
   */
  const startDraw = () => {
    if (daily) {
      return dailyDraw(pack, daily.day);
    }

    if (story) {
      return startStoryDraw(pack, story.scene, story.difficulty);
    }

    if (training) {
      return trainingDraw(pack, minigame, opts, training.itemIds);
    }

    const missed = stateRef.current.lastMissed ?? loadedMissedRef.current;

    if (practice && minigame.startPracticeDraw) {
      const left =
        practisedRef.current && missed ? keepOnly(practice, missed) : [];

      practisedRef.current = true;

      return minigame.startPracticeDraw(
        pack,
        opts,
        left.length ? left : practice,
      );
    }

    const draw = minigame.startDraw(pack, opts);
    const due = dueRef.current;

    if (due?.length) {
      draw.workIn(due);
    }

    return draw;
  };

  const advance = () => {
    const draw = drawRef.current ?? startDraw();

    drawRef.current = draw;
    const last = stateRef.current.rounds.at(-1);

    if (last) {
      draw.settle?.(last.round, last.reason);
    }

    dispatch({
      type: "next",
      round: draw.next(),
      at: performance.now(),
    });
  };

  // GO: a fresh draw order and duel id, and the first round.
  const begin = () => {
    duelIdRef.current = newDuelId();
    setSettled(false);
    drawRef.current = startDraw();
    dispatch({
      type: "start",
      round: drawRef.current.next(),
      at: performance.now(),
    });
  };

  const fuseLit = useRoundClock({ state, dispatch, begin, advance });

  /** START on the ready screen, or play again after game over. */
  const start = () => dispatch({ type: "countdown" });

  /** BACK during the duel or at game over: sent as leaving it is, then the ready screen (#1175). */
  const toReady = () => {
    send(true);
    dispatch({ type: "ready" });
  };

  const submit = (answer: string, itemId?: string) => {
    dispatch(answered(pack, minigame, stateRef.current.round, answer, itemId));
  };

  /** Listening: the round's word has been said once. */
  const spoken = () => dispatch({ type: "spoken" });

  // The duel keeps the sample it opened with, but the settings chips can
  // change on the ready screen: until the first round, it shows the sample
  // and the time that round will have for the settings as they are now
  // (#858, as Dance-off's beat; Ticket office's answer row, #1248).
  const waiting =
    story == null && (state.phase === "idle" || state.phase === "countdown");
  const sample = waiting ? minigame.sampleRound(pack, opts) : null;
  const shown = sample
    ? { ...state, round: sample, fuseMs: dealtFuse(minigame.id, 1, sample) }
    : state;

  return {
    state: shown,
    fuseLit,
    settled,
    start,
    retrySave: retry,
    toReady,
    submit,
    spoken,
  };
}
