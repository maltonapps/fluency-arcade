import {
  boardFuseMs,
  FUSE_SEGMENTS,
  RULES,
} from "@fluency-arcade/core/config/game";
import {
  type BoardClock,
  clockFor,
} from "@fluency-arcade/core/game/boardClock";
import type { DuelAction, DuelState } from "@fluency-arcade/core/game/duel";
import { fuseLitAt, holdMs } from "@fluency-arcade/core/game/roundClock";
import {
  type Dispatch,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";

/**
 * A solo game's clock on this device, for `useSoloDuel`: the countdown, the fuse while a round is live, Matching
 * pairs' animations, and holding each outcome on screen before the next
 * round or game over. `begin` runs on GO and deals the first round;
 * `advance` deals the next one. Returns the fuse's lit segments.
 */
export function useRoundClock({
  state,
  dispatch,
  begin,
  advance,
}: {
  state: DuelState;
  dispatch: Dispatch<DuelAction>;
  begin: () => void;
  advance: () => void;
}) {
  const [fuseLit, setFuseLit] = useState(FUSE_SEGMENTS);
  // A Matching pairs board has one fuse, started when the board is dealt: each
  // pair made moves on to a new round, so the deadline outlives the round.
  const boardClockRef = useRef<BoardClock | null>(null);
  const { phase, round, fuseMs, outcome, fxKey, count, animating } = state;
  const { board } = round;
  // The fuse waits for Listening's word to be said once.
  const waiting = !state.promptSpoken;

  // The fuse burns while a prompt is live; running out is a timeout.
  useEffect(() => {
    if (phase !== "playing" || waiting) {
      return;
    }

    const now = performance.now();
    const total = board ? boardFuseMs(fuseMs, board.pairs.length) : fuseMs;
    let deadline = now + total;

    if (board) {
      boardClockRef.current = clockFor(
        boardClockRef.current,
        board.id,
        now,
        total,
      );
      deadline = boardClockRef.current.deadline;
    }

    const id = setInterval(() => {
      const lit = fuseLitAt(deadline - performance.now(), total);

      setFuseLit(lit);

      if (lit === 0) {
        clearInterval(id);
        dispatch({
          type: "resolve",
          loser: "you",
          reason: "timeout",
          at: performance.now(),
        });
      }
    }, 50);

    return () => clearInterval(id);
  }, [phase, round, board, fuseMs, waiting, dispatch]);

  // Matching pairs: each pair's animation ends on its own time, however many are running.
  useEffect(() => {
    const timers = animating.map((pair) =>
      setTimeout(
        () => dispatch({ type: "pairDone", key: pair.key }),
        Math.max(0, pair.doneAt - performance.now()),
      ),
    );

    return () => timers.forEach((t) => clearTimeout(t));
  }, [animating, dispatch]);

  // The hold and countdown timeouts below run on the game's state, not on these functions' identity.
  const beginFromEffect = useEffectEvent(() => {
    boardClockRef.current = null;
    setFuseLit(FUSE_SEGMENTS);
    begin();
  });
  const advanceFromEffect = useEffectEvent(() => {
    setFuseLit(FUSE_SEGMENTS);
    advance();
  });

  // After an outcome: hold it on screen, then the next prompt or game over.
  useEffect(() => {
    if (phase !== "resolving" || !outcome) {
      return;
    }

    const t = setTimeout(
      () => {
        if (outcome.gameOver) {
          dispatch({ type: "gameOver" });
        } else {
          advanceFromEffect();
        }
      },
      holdMs(outcome, round),
    );

    return () => clearTimeout(t);
  }, [phase, outcome, fxKey, round, dispatch]);

  // Countdown: one beat per number, a shorter one on GO, then the first round.
  useEffect(() => {
    if (phase !== "countdown") {
      return;
    }

    const t = setTimeout(
      () => {
        if (count > 0) {
          dispatch({ type: "tick" });
        } else {
          beginFromEffect();
        }
      },
      count > 0 ? RULES.countdownBeatMs : RULES.countdownGoMs,
    );

    return () => clearTimeout(t);
  }, [phase, count, dispatch]);

  return fuseLit;
}
