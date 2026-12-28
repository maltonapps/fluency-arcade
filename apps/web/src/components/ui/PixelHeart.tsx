import { HEART_ROWS } from "@fluency-arcade/core/config/pixelArt";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

const CELLS: Array<[number, number]> = HEART_ROWS.flatMap((row, y) =>
  Array.from(row).flatMap((c, x) =>
    c === "1" ? [[x, y] as [number, number]] : [],
  ),
);

function HeartSvg({ fill, highlight }: { fill: string; highlight?: boolean }) {
  return (
    <svg
      viewBox="0 0 7 6"
      className={u.heartSvg}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {CELLS.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />
      ))}
      {highlight && <rect x={1} y={1} width={1} height={1} fill="#FFFFFF" />}
    </svg>
  );
}

/** One 7×6 pixel heart. `breaking` plays the flash-and-jolt break effect; `pulsing` beats it while it is about to break. */
function PixelHeart({
  full,
  color,
  breaking,
  pulsing,
}: {
  full: boolean;
  color: string;
  breaking?: boolean;
  pulsing?: boolean;
}) {
  return (
    <span
      className={`${u.heart} ${breaking ? u.heartBreaking : ""} ${pulsing ? u.heartPulsing : ""}`}
    >
      <HeartSvg fill={full ? color : "var(--heart-empty)"} highlight={full} />
      {breaking && (
        <span className={u.heartFlash}>
          <HeartSvg fill="#FFFFFF" />
        </span>
      )}
    </span>
  );
}

export function HeartRow({
  count,
  max,
  color,
  breakingIndex,
  fxKey,
  label,
  pulseIndex = null,
}: {
  count: number;
  max: number;
  color: string;
  breakingIndex: number | null;
  fxKey: number;
  label: string;
  /** The heart about to break, beating; null when none is. */
  pulseIndex?: number | null;
}) {
  return (
    <span className={u.heartRow} role="img" aria-label={label}>
      {Array.from({ length: max }, (_, i) => (
        <PixelHeart
          key={i === breakingIndex ? `b-${fxKey}` : `h-${i}`}
          full={i < count}
          color={color}
          breaking={i === breakingIndex}
          pulsing={i === pulseIndex}
        />
      ))}
    </span>
  );
}
