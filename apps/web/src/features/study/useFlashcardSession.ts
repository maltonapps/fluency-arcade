import {
  startSession,
  studyRecordOf,
  studyReducer,
} from "@fluency-arcade/core/features/study/flashcards";
import { RATINGS } from "@fluency-arcade/core/game/fsrs/cardOf";
import { useEffect, useEffectEvent, useReducer, useRef } from "react";

import {
  keyOwnedElsewhere,
  numberKey,
} from "@fluency-arcade/web-ui/lib/keys.ts";
import { useEscape } from "@fluency-arcade/web-ui/lib/useEscape.ts";

import { sendRecord } from "../duel/history";
import type { StudyRun } from "./studyDealing";

/**
 * A flashcard session wired to the clock, the keys and word history: Space
 * or Enter flips, 1 to 4 rate, Escape leaves. The ratings given are sent
 * once, as one duel (with no direction under BOTH, each round in its
 * card's), when the session ends, when the player leaves it
 * (`leave`, then `onLeave`) or when the screen closes; a session with none
 * rated sends nothing.
 */
export function useFlashcardSession(
  id: string,
  run: StudyRun,
  onLeave: () => void,
) {
  const [state, dispatch] = useReducer(studyReducer, run.cards, (cards) =>
    startSession(
      cards.map((c) => c.itemId),
      Date.now(),
    ),
  );
  const sentRef = useRef(false);
  const over = state.queue.length === 0;

  const send = () => {
    if (sentRef.current || state.ratings.length === 0) {
      return;
    }

    sentRef.current = true;
    void sendRecord(
      studyRecordOf(
        id,
        run.direction === "both"
          ? {
              packId: run.pack.meta.id,
              direction: null,
              directions: new Map(
                run.cards.map((c) => [c.itemId, c.direction]),
              ),
            }
          : { packId: run.pack.meta.id, direction: run.direction },
        state,
        Date.now(),
      ),
    );
  };
  const sendFromEffect = useEffectEvent(send);

  useEffect(() => {
    if (over) {
      sendFromEffect();
    }
  }, [over]);

  // Leaving by the top bar's links, or closing the screen, keeps what was rated.
  useEffect(() => () => sendFromEffect(), []);

  const leave = () => {
    send();
    onLeave();
  };

  useEscape(leave);

  const flip = () => dispatch({ type: "flip", at: Date.now() });
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (keyOwnedElsewhere(e) || over) {
      return;
    }

    const n = numberKey(e, RATINGS.length);

    if (state.flippedAt !== null && n !== undefined) {
      dispatch({ type: "rate", rating: RATINGS[n - 1], at: Date.now() });
    } else if (
      state.flippedAt === null &&
      (e.key === " " || e.key === "Enter") &&
      !(
        e.target instanceof HTMLButtonElement ||
        e.target instanceof HTMLAnchorElement
      )
    ) {
      e.preventDefault();
      flip();
    }
  });

  useEffect(() => {
    const listen = (e: KeyboardEvent) => onKey(e);

    window.addEventListener("keydown", listen);

    return () => window.removeEventListener("keydown", listen);
  }, []);

  return { state, over, flip, dispatch, leave };
}
