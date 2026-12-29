/** The account menu's LANGUAGE row: a pixel speech bubble, filled in the accent colour. */
export function LanguageIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 7 7"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0 0h7v1h-7zM0 1h1v4h-1zM6 1h1v4h-1zM0 5h3v1h-3zM4 5h3v1h-3zM1 6h2v1h-2z"
      />
      <path fill="var(--accent)" d="M1 1h5v4h-5zM3 5h1v1h-1z" />
      <path fill="currentColor" d="M2 2h3v1h-3zM2 3h2v1h-2z" />
    </svg>
  );
}
