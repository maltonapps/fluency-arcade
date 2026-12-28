"use client";

import { RULES } from "@fluency-arcade/core/config/game";
import type { StikPose } from "@fluency-arcade/core/features/coach/stik";
import {
  type TapPose,
  tapReaction,
} from "@fluency-arcade/core/features/coach/stikTap";
import { type CSSProperties, useEffect, useState } from "react";

import styles from "./stik.module.css";

/** A tap's reaction (#626): `from` is the placement's pose it was tapped over. */
interface Tap {
  pose: TapPose;
  from: StikPose;
  /** Counts taps, so each one restarts its reaction. */
  n: number;
  ended: boolean;
}

/** Right and miss play once and then idle, so after a tap Stik idles. */
const settled = (pose: StikPose): StikPose =>
  pose === "right" || pose === "miss" ? "idle" : pose;

/**
 * Stik, the joystick character: idles, or plays a reaction once and goes back to
 * idling. Decorative, so the meaning stays in the text around it. Key it by
 * the event (an outcome's `fxKey`) so the same reaction twice plays twice.
 * A one-off reaction plays over `reactMs`, its feedback band's length (the
 * pause after a right answer unless told).
 * A click or tap plays a random reaction (#626); the placement's own pose
 * changing (a game's reaction, the fuse) replaces it at once.
 * The placement sizes it by setting `--stik-px`, the size of one art pixel.
 */
export function Stik({
  pose,
  reactMs = RULES.hitPauseMs,
  className,
}: {
  pose: StikPose;
  reactMs?: number;
  className?: string;
}) {
  const [tap, setTap] = useState<Tap | null>(null);

  // The placement's pose moving on (a game's reaction, the fuse) ends the tap.
  if (tap && tap.from !== pose) {
    setTap(null);
  }

  const tapping = tap !== null && !tap.ended;
  const shown = tapping ? tap.pose : tap ? settled(pose) : pose;

  useEffect(() => {
    if (!tap || tap.ended) {
      return;
    }

    const id = setTimeout(() => {
      setTap({ ...tap, ended: true });
    }, RULES.hitPauseMs);

    return () => {
      clearTimeout(id);
    };
  }, [tap]);

  return (
    // A mouse and touch easter egg only: Stik stays out of the tab order and
    // hidden from screen readers. Pressing it never takes focus, so the answer
    // box keeps it (and a phone keeps its keyboard open). The reaction starts
    // on click, not press: the new key swaps the element, and a press that
    // lost its target would land on the parent and take focus after all.
    <span
      key={tap?.n ?? 0}
      className={`${styles.stik} ${styles[shown]} ${className ?? ""}`}
      style={
        {
          "--stik-react": `${tapping ? RULES.hitPauseMs : reactMs}ms`,
        } as CSSProperties
      }
      data-pose={shown}
      aria-hidden="true"
      onClick={(e) => {
        // Stik inside a link (the WORDBIES door) plays, not follows it.
        e.preventDefault();
        e.stopPropagation();
        setTap({
          pose: tapReaction(tap?.pose ?? null),
          from: pose,
          n: (tap?.n ?? 0) + 1,
          ended: false,
        });
      }}
      onMouseDown={(e) => {
        e.preventDefault();
      }}
    />
  );
}

/** Stik dizzy above an error message (design round 32, spot 3A). */
export function ErrorStik() {
  return <Stik pose="dizzy" className={styles.error} />;
}
