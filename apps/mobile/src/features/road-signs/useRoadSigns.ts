import { ROAD_SIGNS } from "@fluency-arcade/core/config/roadSigns";
import {
  initialRoadSigns,
  moreToAnswer,
  roadSignsReducer,
} from "@fluency-arcade/core/features/road-signs/roadSigns";
import {
  sampleSign,
  startSignDraw,
} from "@fluency-arcade/core/features/road-signs/signRounds";
import { signTime } from "@fluency-arcade/core/features/road-signs/signTime";
import type { ArcadeBook, Difficulty } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";
import { AppState } from "react-native";

import { useSoloDuelSounds } from "@/features/sound/useSoloDuelSounds";
import { useRoundClock } from "@/game/useRoundClock";

import { roadWatch } from "./roadWatch";

/**
 * A Road signs run's controller, the web's (`useRoadSigns`) on this device:
 * wires core's pure reducer to a solo duel's clock and sounds, the signs'
 * own time on the road, the run's draw and the app going to the background
 * (`roadWatch`). Each run, play again included, deals a fresh draw.
 * `arcade` is what it deals from (#1247); `best` the account's best in this
 * pack, null until it is read, or when that read failed.
 */
export function useRoadSigns(
  pack: LanguagePack,
  difficulty: Difficulty,
  arcade: ArcadeBook,
  best: number | null,
) {
  const [state, dispatch] = useReducer(roadSignsReducer, undefined, () =>
    initialRoadSigns(sampleSign(pack), best),
  );
  const drawRef = useRef<ReturnType<typeof startSignDraw> | null>(null);
  const [watch] = useState(roadWatch);
  // Goes up when a sign that passed in the background is shown again.
  const [showing, setShowing] = useState(0);
  const { phase, step, turn, signs, signMs } = state;

  // The account's best, once read: the reducer marks a new best against it.
  useEffect(() => {
    dispatch({ type: "loadBest", best });
  }, [best]);

  // GO: a fresh draw, and the first round's signs.
  const begin = () => {
    const draw = startSignDraw(pack, difficulty, arcade);

    drawRef.current = draw;
    dispatch({
      type: "go",
      signs: draw.next(),
      difficulty,
      at: performance.now(),
    });
  };

  const deal = () => {
    const dealt = drawRef.current?.next();

    if (dealt) {
      dispatch({ type: "deal", signs: dealt, at: performance.now() });
    }
  };

  // After an outcome's hold: HARD's second answer, or the next round's
  // signs, which wait for the app to be back in front.
  const advance = () => {
    if (moreToAnswer(state)) {
      dispatch({ type: "answerNext", at: performance.now() });
    } else if (watch.roundDue()) {
      deal();
    }
  };

  const onAppChange = useEffectEvent((active: boolean) => {
    const back = watch.appChange(active, performance.now());

    if (back.showAgain) {
      setShowing((n) => n + 1);
    }

    if (back.deal) {
      deal();
    }
  });

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (status) =>
      onAppChange(status === "active"),
    );

    return () => subscription.remove();
  }, []);

  const fuseLit = useRoundClock({ state, dispatch, begin, advance });

  useSoloDuelSounds(state, fuseLit);

  // A sign rides in, stands for the sign time and rides out; HARD's first
  // leaves the road empty a moment before its second.
  const last = turn + 1 >= signs.length;

  useEffect(() => {
    if (phase !== "playing" || step !== "sign") {
      return;
    }

    const ms =
      2 * ROAD_SIGNS.rideMs + signMs + (last ? 0 : ROAD_SIGNS.betweenMs);

    watch.signUp(performance.now() + ms);
    const t = setTimeout(() => {
      if (watch.signGone()) {
        dispatch({ type: "passed", at: performance.now() });
      }
    }, ms);

    return () => {
      clearTimeout(t);
      watch.signDown();
    };
  }, [phase, step, turn, signs, signMs, last, showing, watch]);

  // Until GO the scene and the answers follow the ready screen's difficulty chip.
  const waiting = phase === "idle" || phase === "countdown";

  return {
    state: waiting
      ? { ...state, difficulty, signMs: signTime(1, difficulty) }
      : state,
    showing,
    fuseLit,
    /** START on the ready screen, or play again after game over. */
    start: () => dispatch({ type: "countdown" }),
    /** BACK to the ready screen (#1175); the screen sends the run first, as leaving does. */
    ready: () => dispatch({ type: "ready" }),
    pick: (option: string) =>
      dispatch({ type: "pick", option, at: performance.now() }),
    /** Takes each step of the run's save (`useSaveGame`). */
    onSaveStep: dispatch,
  };
}
