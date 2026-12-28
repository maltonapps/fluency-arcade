import { WORD_LESSON } from "@fluency-arcade/core/config/game";
import {
  FIRST_STEP,
  isFinished,
  type LessonAction,
  type LessonState,
  pickResult,
  wordLesson,
} from "@fluency-arcade/core/features/lessons/lessonDrill";
import { lessonRecordOf } from "@fluency-arcade/core/features/lessons/lessonRecord";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import type { PackShell, WordItem } from "@fluency-arcade/core/packs/types";
import { useEffect, useLayoutEffect, useReducer, useRef } from "react";

import { useScreenAccount } from "@/components/ScreenAccount";
import { newDuelId, sendRecord } from "@/features/duel/history";
import { useSpeech } from "@/features/sound/useSpeech";

import { holdLesson, sendHeld } from "./heldLessons";
import { addLessons } from "./server/lessonsAdd";

const NOTHING = () => {};

/**
 * One word lesson's state from MEET 5 WORDS (#1299), and the beat after a
 * drill pick: right or wrong shows, then the next round (or at once, on
 * `next`). The pick that ends the drill counts the lesson as done, and sends
 * an account the lesson and its rounds, for its word history; a guest's
 * lesson stays in this browser and the rounds go nowhere. On a round that
 * picks a word, the word is said once picked, where a voice for the language
 * is known. Leaving the page keeps nothing: Next keeps a page's state while it
 * is hidden, so the lesson goes back to its first step as it hides.
 */
export function useLesson(
  pack: PackShell,
  topic: Topic,
  n: number,
  words: readonly WordItem[],
) {
  const packId = pack.meta.id;
  const speech = useSpeech(pack.meta.target.code);
  const account = useScreenAccount().user?.id ?? null;
  const [state, dispatch] = useReducer(
    (s: LessonState, a: LessonAction) => wordLesson(words, s, a),
    FIRST_STEP,
  );
  // The drill's duel id, made at START: a pick handled twice sends one record, kept once.
  const duelId = useRef("");
  const result = pickResult(state);

  useLayoutEffect(() => () => dispatch({ type: "again" }), []);

  useEffect(() => {
    if (!result) {
      return;
    }

    const id = setTimeout(
      () => dispatch({ type: "next", at: Date.now() }),
      result === "right" ? WORD_LESSON.rightBeatMs : WORD_LESSON.wrongBeatMs,
    );

    return () => clearTimeout(id);
  }, [result]);

  const pick = (wordId: string) => {
    const round = state.step === "drill" ? state.rounds.at(state.round) : null;

    if (!round || result != null) {
      return;
    }

    const action = { type: "pick", wordId, at: Date.now() } as const;
    const after = wordLesson(words, state, action);

    dispatch(action);

    if (round.kind === "toTarget" && speech.canSay) {
      speech.say(round.word.target, NOTHING);
    }

    if (isFinished(after)) {
      const record = lessonRecordOf(duelId.current, packId, after);

      holdLesson(account, packId, topic, n);

      if (account) {
        void sendHeld(account, addLessons);
      }

      if (record) {
        void sendRecord(record);
      }
    }
  };

  return {
    state,
    pick,
    start: () => {
      duelId.current = newDuelId();
      dispatch({ type: "start", seed: String(Math.random()), at: Date.now() });
    },
    next: () => dispatch({ type: "next", at: Date.now() }),
    again: () => dispatch({ type: "again" }),
  };
}
