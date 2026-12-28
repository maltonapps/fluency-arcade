/** The pixel `<` of a game bar's BACK (round 54, option A's frameless glyph). */
export function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 4 7"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M3 0h1v1h-1zM2 1h1v1h-1zM1 2h1v1h-1zM0 3h1v1h-1zM1 4h1v1h-1zM2 5h1v1h-1zM3 6h1v1h-1z"
      />
    </svg>
  );
}

/** The pixel chevron pointing down, on a row that opens a list (PRACTISE's settings, #1415). */
export function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 7 4"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0 0h1v1h-1zM1 1h1v1h-1zM2 2h1v1h-1zM3 3h1v1h-1zM4 2h1v1h-1zM5 1h1v1h-1zM6 0h1v1h-1z"
      />
    </svg>
  );
}
