import { ringCircles } from "@fluency-arcade/core/features/progress-page/ring";
import type { ReactNode } from "react";

import c from "./charts.module.css";

/**
 * A ring (round 73, option B): a share as a teal arc over a track cut into
 * 40 segments, a second share as an ink arc inside it (PACK COVERAGE's
 * SOLID), and what it shows in the middle. A null share draws the track
 * alone (loading, never played); no shares draw SPEED's dashed circle.
 * Drawn at `size` (its tablet and desktop size); `className` sets the size
 * it shows at, so a phone's smaller ring keeps its proportions.
 */
export function Ring({
  size,
  thick,
  shares,
  label,
  className,
  children,
}: {
  size: number;
  /** The stroke, as a share of `size`. */
  thick: number;
  /** Shares 0 to 1, outermost first. */
  shares: readonly (number | null)[];
  /** What the ring shows, in words; null when the text beside it says so. */
  label: string | null;
  className: string;
  children?: ReactNode;
}) {
  const mid = size / 2;
  const at = { cx: mid, cy: mid, fill: "none" };

  return (
    <span
      className={`${c.ring} ${className}`}
      {...(label === null
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": label })}
    >
      <svg viewBox={`0 0 ${String(size)} ${String(size)}`} aria-hidden="true">
        {shares.length === 0 ? (
          <circle {...at} r={mid - 3} className={c.dashed} />
        ) : (
          ringCircles(size, thick, shares).map((circle, i) => (
            // Fixed while shown: one circle per share, outermost first.
            <g key={i} strokeWidth={circle.width}>
              <circle {...at} r={circle.r} className={c.track} />
              {circle.arc !== null && (
                <circle
                  {...at}
                  r={circle.r}
                  className={i === 0 ? c.arc : c.arcInner}
                  strokeDasharray={circle.arc}
                  transform={`rotate(-90 ${String(mid)} ${String(mid)})`}
                />
              )}
              <circle
                {...at}
                r={circle.r}
                className={c.ticks}
                strokeWidth={circle.width + 1}
                strokeDasharray={circle.ticks}
              />
            </g>
          ))
        )}
      </svg>
      <span className={c.middle}>{children}</span>
    </span>
  );
}
