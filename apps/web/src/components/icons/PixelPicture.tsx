import { ART_COLORS } from "@fluency-arcade/core/features/premium/premiumArt";

/** The theme's colours by name; white and the streak flame's orange have no variable of their own. */
const FILLS = {
  ink: "var(--ink)",
  white: "#fff",
  accent: "var(--accent)",
  rival: "var(--rival)",
  player: "var(--player)",
  flame: "#ff8a3d",
} as const satisfies Record<
  (typeof ART_COLORS)[keyof typeof ART_COLORS],
  string
>;

const isArtColor = (letter: string): letter is keyof typeof ART_COLORS =>
  letter in ART_COLORS;

/** A picture written one letter a pixel (`ART_COLORS`), in the theme's colours; decorative, as the text beside it says what it is. */
export function PixelPicture({
  rows,
  className,
}: {
  rows: readonly string[];
  className?: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${String(rows.at(0)?.length ?? 0)} ${String(rows.length)}`}
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {rows.flatMap((row, y) =>
        Array.from(row, (letter, x) =>
          isArtColor(letter) ? (
            <rect
              key={`${String(x)}-${String(y)}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={FILLS[ART_COLORS[letter]]}
            />
          ) : null,
        ),
      )}
    </svg>
  );
}
