/** The daily streak's pixel flame, in the text colour with a pale core. */
export function FlameIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 7 8"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M3 0h1v1h-1zM2 1h2v1h-2zM2 2h3v1h-3zM1 3h5v2h-5zM0 5h7v2h-7zM1 7h5v1h-5z"
      />
      <path fill="var(--board)" d="M3 5h1v1h-1zM2 6h3v1h-3z" />
    </svg>
  );
}
