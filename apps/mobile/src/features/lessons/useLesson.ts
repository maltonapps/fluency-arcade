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
import { voiceFor } from "@fluency-arcade/core/features/sound/voices";
import { withoutClarifier } from "@fluency-arcade/core/lib/matching";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import type { PackShell, WordItem } from "@fluency-arcade/core/packs/types";
import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useEffect, useReducer, useRef } from "react";

import { authClient } from "@/features/account/authClient";
import { useDeviceVoices } from "@/game/minigames/listening/useDeviceVoices";
import { sayLine, stopSpeech } from "@/game/minigames/listening/useSpokenWord";

import { deviceLessons } from "./deviceLessons";
import { saveLesson } from "./saveLesson";

const NOTHING = () => {};

/**
 * One word lesson's state from MEET 5 WORDS, as the web's `useLesson`
 * (#1299), and the beat after a drill pick: right or wrong shows, then the
 * next round. The pick that ends the drill counts the lesson as done and sends
 * the account the lesson and its rounds, for its word history. On a round that
 * picks a word, the word is said once picked, where the device has a voice
 * for the language. Leaving the screen keeps nothing. Suspends until the
 * device's voices are known.
 */
export function useLesson(
  pack: PackShell,
  topic: Topic,
  n: number,
  words: readonly WordItem[],
) {
  const packId = pack.meta.id;
  const { code, voices } = pack.meta.target;
  const voice = voiceFor(useDeviceVoices(), code, voices ?? []);
  const account = authClient.useSession().data?.user.id;
  const queryClient = useQueryClient();
  const [state, dispatch] = useReducer(
    (s: LessonState, a: LessonAction) => wordLesson(words, s, a),
    FIRST_STEP,
  );
  // The drill's duel id, made at START: a pick handled twice sends one record, kept once.
  const duelId = useRef("");
  const result = pickResult(state);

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

  // Leaving the screen cuts the word said off.
  useEffect(() => () => void stopSpeech(), []);

  const pick = (wordId: string) => {
    if (state.step !== "drill" || result != null) {
      return;
    }

    const round = state.rounds.at(state.round);
    const action = { type: "pick", wordId, at: Date.now() } as const;
    const after = wordLesson(words, state, action);

    dispatch(action);

    if (round?.kind === "toTarget" && voice) {
      sayLine(withoutClarifier(round.word.target), code, voice, NOTHING);
    }

    if (isFinished(after)) {
      const record = lessonRecordOf(duelId.current, packId, after);

      if (account != null) {
        void deviceLessons.finish(queryClient, { account, packId, topic, n });
      }

      if (record) {
        void saveLesson(queryClient, record, state.startedAt);
      }
    }
  };

  return {
    state,
    pick,
    start: () => {
      duelId.current = randomUUID();
      dispatch({ type: "start", seed: String(Math.random()), at: Date.now() });
    },
    /** A judged round's next, before its beat is over (Enter on a desktop). */
    goOn: () => dispatch({ type: "next", at: Date.now() }),
    again: () => dispatch({ type: "again" }),
  };
}
