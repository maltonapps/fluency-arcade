import c from "./charts.module.css";

const BAR = {
  solid: c.bar,
  right: c.bar,
  speed: c.barSpeed,
  slow: c.barSlow,
} as const;

/**
 * A lane's bars (round 73, option B): oldest first, the newest teal (TOO
 * SLOW's red, outlined), a point without play a gap. `newest` labels the
 * newest bar (an opened row's charts); `aria` names the plot, or null when
 * a lane beside it already reads it out.
 */
export function Bars({
  heights,
  kind,
  newest = null,
  aria,
  className,
}: {
  /** 0 to 1, oldest first. */
  heights: readonly number[];
  kind: keyof typeof BAR;
  newest?: string | null;
  aria: string | null;
  className: string;
}) {
  const last = heights.length - 1;

  return (
    <span
      className={`${c.bars} ${className}`}
      {...(aria === null
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": aria })}
    >
      {heights.map((h, i) => (
        // Fixed while shown: one slot per point, oldest first.
        <span key={i} className={c.slot}>
          <span
            className={`${BAR[kind]} ${i === last ? c.now : ""}`}
            style={{ height: `${String(100 * h)}%` }}
          >
            {i === last && newest !== null && (
              <span className={c.newest} aria-hidden="true">
                {newest}
              </span>
            )}
          </span>
        </span>
      ))}
    </span>
  );
}
