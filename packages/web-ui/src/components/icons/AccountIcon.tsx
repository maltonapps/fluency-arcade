/** The account menu's ACCOUNT row: a pixel person, its head in the player's colour. */
export function AccountIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 6 7"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M1 0h4v1h-4zM0 1h1v2h-1zM5 1h1v2h-1zM1 3h4v1h-4zM0 5h6v2h-6z"
      />
      <path fill="var(--player)" d="M1 1h4v2h-4z" />
    </svg>
  );
}
