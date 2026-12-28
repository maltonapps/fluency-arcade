"use client";

import { LETTER_SOUP } from "@fluency-arcade/core/config/letterSoup";
import type { SoupState } from "@fluency-arcade/core/features/letter-soup/soupRun";
import type { CSSProperties, ReactNode } from "react";

import { Stik } from "@fluency-arcade/web-ui/features/coach/Stik.tsx";

import game from "../duel/game.module.css";
import s from "./letterSoup.module.css";

/** The soup bowl's sheet: an empty bowl, then a ladle more in each of its frames. */
const BOWL_LEVELS = 6;

/** Bowls drawn on the counter: more than the widest screen shows before they scroll off its left. */
const COUNTER_BOWLS = 30;

type SceneState = Pick<SoupState, "band" | "bowl" | "pots" | "dealt" | "found">;

/** The hat's frames for each of Stik's poses here. */
const HAT = {
  idle: s.hatIdle,
  right: s.hatRight,
  miss: s.hatMiss,
} as const;

/**
 * Stik in his chef's hat, his ladle and the stock pot: he cheers as a bowl
 * is cleared and winces at TIME UP while the pot boils over, and ladles
 * soup for each word found.
 */
function Chef({ state }: { state: SceneState }) {
  const { band, pots, found } = state;
  const pose =
    band?.kind === "timeUp"
      ? "miss"
      : band?.kind === "cleared"
        ? "right"
        : "idle";
  // A reaction plays over its band, then Stik idles.
  const reactMs =
    pose === "miss" ? LETTER_SOUP.timeUpMs : LETTER_SOUP.bowlBandMs;

  return (
    <>
      {/* Keyed so the hat's frames start with Stik's own. */}
      <span
        key={`${pots}-${pose}`}
        className={s.chef}
        style={{ "--react": `${reactMs}ms` } as CSSProperties}
      >
        <Stik pose={pose} reactMs={reactMs} className={s.stik} />
        <span className={`${s.hat} ${HAT[pose]}`} />
      </span>
      <span
        key={`ladle-${pots}-${found.length}`}
        className={`${s.ladle} ${found.length > 0 ? s.ladling : ""}`}
      />
      <span
        className={`${s.stockPot} ${band?.kind === "timeUp" ? s.boilingOver : ""}`}
      />
    </>
  );
}

/** One bowl on the counter per bowl cleared this run, then the one being filled: a ladle more for each word found. */
function CounterBowls({ state }: { state: SceneState }) {
  const { dealt, found, band, bowl } = state;
  const served = Math.min(bowl - 1, COUNTER_BOWLS);
  // A cleared bowl has joined the row: the next one waits, empty.
  const level =
    dealt && band?.kind !== "cleared"
      ? Math.round((found.length * BOWL_LEVELS) / dealt.pot.placed.length)
      : 0;

  return (
    <span className={s.bowls}>
      {/* Index keys: bowls are only ever added at the end. */}
      {Array.from({ length: served }, (_, i) => (
        <span
          key={i}
          className={s.bowl}
          style={{ "--level": BOWL_LEVELS } as CSSProperties}
        />
      ))}
      <span className={s.bowl} style={{ "--level": level } as CSSProperties} />
    </span>
  );
}

/**
 * The soup stall over the pot (#1290): the awning and wall, Stik at the
 * counter with his ladle and stock pot, the bowls served this run, the
 * lantern. Only the band (`SoupBand`, its children) is read out; the rest
 * is a picture.
 */
export function SoupScene({
  state,
  over = false,
  children,
}: {
  state: SceneState;
  /** Game over: the stall stays as its strip, on a short phone too. */
  over?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={`${s.scene} ${over ? `${game.overStrip} ${s.sceneOver}` : ""}`}
    >
      <span className={s.art} aria-hidden="true">
        <span className={s.lantern} />
        <Chef state={state} />
        <span className={s.counter} />
        <CounterBowls state={state} />
      </span>
      {children}
    </div>
  );
}
