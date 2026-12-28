"use client";

import { COACH } from "@fluency-arcade/core/config/game";
import type { CoachPart } from "@fluency-arcade/core/features/coach/coachParts";
import {
  charMs,
  fitsBeside,
  tipChars,
} from "@fluency-arcade/core/features/coach/coachPhase";
import type { StikPose } from "@fluency-arcade/core/features/coach/stik";
import { graphemes } from "@fluency-arcade/core/lib/graphemes";
import type { CSSProperties, ReactNode } from "react";

import { type CoachTip, tipKey } from "@/features/coach/coachTip";

import {
  LangSpan,
  wordBreakStyle,
} from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Stik } from "@fluency-arcade/web-ui/features/coach/Stik.tsx";

import { useCoachPhase } from "./useCoachPhase";

import c from "./coach.module.css";

/** The bubble's pixel tail, pointing down-left at Stik, on a 0 0 4 5 viewBox. */
const TAIL_EDGE =
  "M0 4h4v1h-4zM1 3h1v1h-1zM2 2h1v1h-1zM3 1h1v1h-1zM3 0h1v1h-1z";
const TAIL_FILL = "M2 3h2v1h-2zM3 2h1v1h-1z";

/** What Stik says: the tip (a new one plays the arrival again), its pose and its text. */
export type CoachLine<Tip extends object = CoachTip> = {
  tip: Tip;
  pose: StikPose;
  text: readonly CoachPart[];
};

/** The tip's characters, each its own span so typing reveals text already laid out. */
function TypedText({ text }: { text: readonly CoachPart[] }) {
  let i = 0;
  const chars = (s: string) =>
    graphemes(s).map((ch) => (
      <span key={i} className={c.char} style={{ "--i": i++ } as CSSProperties}>
        {ch}
      </span>
    ));

  return text.map((part, n) =>
    typeof part === "string" ? (
      chars(part)
    ) : (
      <span
        key={`w${n}`}
        lang={part.lang}
        dir={part.dir}
        className={part.good ? c.goodWord : c.word}
        style={wordBreakStyle(part)}
      >
        {chars(part.text)}
      </span>
    ),
  );
}

/**
 * Stik the stats coach (design round 33): one Stik and one speech bubble
 * holding one tip and at most one button. It loads like a chat message: dots
 * while `line` is null, then the bubble opens, the tip types in and the
 * button fades up. Its box is reserved at full height, so nothing around it
 * moves; the hub's strip on a phone or tablet is sized by the tip's text
 * instead, laid out unseen before it types in. Screen readers get the
 * whole tip once, through a polite live region.
 */
export function CoachBubble({
  line,
  reserve,
  action,
  className,
}: {
  line: CoachLine<object> | null;
  /** Laid out unseen while `line` is null, so the strip already has the tip's size. */
  reserve?: CoachLine<object> | null;
  action?: ReactNode;
  /** Sizes the reserved box for its screen, such as game over's shorter row. */
  className?: string;
}) {
  const chars = line ? tipChars(line.text) : 0;
  const shown = line ?? reserve;
  const { phase, skip } = useCoachPhase(line && tipKey(line.tip), chars);
  const talking = phase === "typing" || phase === "done";
  const vars = {
    "--coach-open": `${COACH.openMs}ms`,
    "--coach-char": `${charMs(chars)}ms`,
    "--coach-typed": `${chars * charMs(chars) + COACH.buttonDelayMs}ms`,
    "--coach-button": `${COACH.buttonMs}ms`,
  } as CSSProperties;

  return (
    <div className={`${c.coach} ${className ?? ""}`} style={vars}>
      <Stik pose={line && talking ? line.pose : "wait"} className={c.stik} />
      {/* A tap skips to the whole message; keyboard and screen-reader users
          lose nothing, as the live region has the whole tip from the start. */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- a pointer-only shortcut, see above */}
      <div className={c.region} data-phase={phase} onClick={skip}>
        <div className={c.bubble}>
          <svg
            viewBox="0 0 4 5"
            className={c.tail}
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path fill="var(--ink)" d={TAIL_EDGE} />
            <path fill="var(--board)" d={TAIL_FILL} />
          </svg>
          <span className={c.dots} aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </div>
        {shown && (
          <div
            className={c.content}
            data-fit={fitsBeside(shown.text) ? "beside" : "under"}
          >
            <p className={c.text} aria-hidden="true">
              <TypedText text={shown.text} />
            </p>
            {action && (
              <div className={c.action} inert={phase !== "done"}>
                {action}
              </div>
            )}
          </div>
        )}
      </div>
      <p className={c.live} role="status">
        {line && phase !== "dots" && phase !== "hold"
          ? line.text.map((part, n) =>
              typeof part === "string" ? part : <LangSpan key={n} t={part} />,
            )
          : null}
      </p>
    </div>
  );
}
