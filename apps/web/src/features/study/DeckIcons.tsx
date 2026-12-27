import s from "./study.module.css";

/** The pixel chevron on a story mode scene's steps. */
export function ChevronIcon() {
  return (
    <svg
      width="6"
      height="10"
      viewBox="0 0 4 7"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0 0h1v1h-1zM1 1h1v1h-1zM2 2h1v1h-1zM3 3h1v1h-1zM2 4h1v1h-1zM1 5h1v1h-1zM0 6h1v1h-1z"
      />
    </svg>
  );
}

/** The play triangle on a story mode scene card's PLAY (board St58A*) and the study screen's START. */
export function PlayIcon() {
  return (
    <svg
      className={s.playIcon}
      viewBox="0 0 4 7"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0 0h1v7h-1zM1 1h1v5h-1zM2 2h1v3h-1zM3 3h1v1h-1z"
      />
    </svg>
  );
}

/** A card stack with a down arrow, on the Anki export: a deck to download. */
export function AnkiDeckIcon() {
  return (
    <svg viewBox="0 0 11 11" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="var(--muted)" d="M3 0h8v1h-8zM10 1h1v7h-1z" />
      <path
        fill="currentColor"
        d="M0 2h9v1h-9zM0 3h1v7h-1zM8 3h1v7h-1zM0 10h9v1h-9zM4 4h1v4h-1zM2 6h1v1h-1zM6 6h1v1h-1zM3 7h1v1h-1zM5 7h1v1h-1z"
      />
    </svg>
  );
}

/**
 * The hub's LESSONS card (#1299): a word card, its face in the accent
 * colour, over five lesson squares, three done and
 * two faint. Drawn on a grid twice as fine as the other cards' 7 × 6: every
 * part is one of their pixels thick, and only the gaps between the squares
 * are half of one, so five fit the box.
 */
export function LessonSquaresIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 14 12"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0 0h14v2h-14zM0 2h2v4h-2zM12 2h2v4h-2zM0 6h14v2h-14zM0 10h2v2h-2zM3 10h2v2h-2zM6 10h2v2h-2z"
      />
      <path fill="var(--accent)" d="M2 2h10v4h-10z" />
      <path fill="var(--muted)" d="M9 10h2v2h-2zM12 10h2v2h-2z" />
    </svg>
  );
}
