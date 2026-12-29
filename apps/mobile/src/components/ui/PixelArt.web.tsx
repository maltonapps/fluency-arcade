/**
 * `PixelArt` in a browser: one shape, as the website's icons are, so no seam
 * shows between its rows at any size, step or browser zoom.
 */
export function PixelArt({
  rows,
  px,
  color,
}: {
  rows: readonly string[];
  px: number;
  color: string;
}) {
  const columns = rows.at(0)?.length ?? 0;
  const runs = rows.flatMap((row, y) =>
    [...row.matchAll(/1+/g)].map(
      (run) => `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`,
    ),
  );

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${columns} ${rows.length}`}
      width={columns * px}
      height={rows.length * px}
      shapeRendering="crispEdges"
      style={{ display: "block", flexShrink: 0 }}
    >
      <path d={runs.join("")} fill={color} />
    </svg>
  );
}
