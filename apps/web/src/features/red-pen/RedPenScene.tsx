import { RED_PEN, RULES } from "@fluency-arcade/core/config/game";
import type { RedPenState } from "@fluency-arcade/core/features/red-pen/redPenRun";
import type { ReactNode } from "react";

import { Stik } from "@fluency-arcade/web-ui/features/coach/Stik.tsx";

import game from "../duel/game.module.css";
import p from "./redPen.module.css";

/**
 * The classroom (#1308): a cream wall with a window and a clock, lilac
 * floorboards, and Stik beside the board with a red pen as tall as he is.
 * He cheers at a right answer and winces at a miss. A picture only: the
 * board (its children) holds everything that is read.
 */
export function RedPenScene({
  state,
  children,
}: {
  state: Pick<RedPenState, "phase" | "outcome" | "fxKey">;
  children: ReactNode;
}) {
  const { phase, outcome, fxKey } = state;
  const pose =
    phase !== "resolving" || !outcome
      ? "idle"
      : outcome.loser === "rival"
        ? "right"
        : "miss";
  // A reaction plays over its outcome's hold, then Stik idles.
  const reactMs = pose === "miss" ? RED_PEN.missHoldMs : RULES.hitPauseMs;

  return (
    <div className={p.scene}>
      <span className={p.art} aria-hidden="true">
        <span className={p.clock} />
        <span className={p.window} />
        <span className={p.floor} />
      </span>
      {children}
      {/* Keyed by the outcome so the same reaction twice plays twice. */}
      <span key={fxKey} className={p.teacher} aria-hidden="true">
        <Stik pose={pose} reactMs={reactMs} className={p.stik} />
        <span className={`${p.pen} ${pose === "right" ? p.penUp : ""}`} />
      </span>
    </div>
  );
}

/** Game over's strip over the result: the classroom without its board, Stik wincing beside his pen. */
export function RedPenStrip() {
  return (
    <div
      className={`${game.overStrip} ${p.scene} ${p.strip}`}
      aria-hidden="true"
    >
      <span className={p.art}>
        <span className={p.clock} />
        <span className={p.window} />
        <span className={p.floor} />
      </span>
      <span className={p.teacher}>
        <Stik pose="miss" className={p.stik} />
        <span className={p.pen} />
      </span>
    </div>
  );
}
