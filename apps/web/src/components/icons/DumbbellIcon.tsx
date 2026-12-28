/** Daily training's pixel dumbbell, in the text colour. */
export function DumbbellIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 9 6"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M1 0h2v1h-2zM6 0h2v1h-2zM0 1h3v1h-3zM6 1h3v1h-3zM0 2h9v2h-9zM0 4h3v1h-3zM6 4h3v1h-3zM1 5h2v1h-2zM6 5h2v1h-2z"
      />
    </svg>
  );
}
