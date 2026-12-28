/** The pixel padlock on what a guest must sign in for (a locked scene, its STUDY step, STUDY MISSED), in the text colour. */
export function LockIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 5 6"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M1 0h3v1h-3zM0 1h1v2h-1zM4 1h1v2h-1zM0 3h5v3h-5z"
      />
    </svg>
  );
}
