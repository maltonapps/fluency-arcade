/*
 * The Wordbook's small pixel icons, drawn in the text colour (the deck's back
 * card in muted). Each is decorative: its button carries the name.
 */

import w from "./wordbook.module.css";

/** The funnel on FILTER. */
export const funnel = (
  <svg
    className={w.funnel}
    viewBox="0 0 9 8"
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <path
      fill="currentColor"
      d="M0 0h9v1h-9zM1 1h7v1h-7zM2 2h5v1h-5zM3 3h3v1h-3zM3 4h3v1h-3zM3 5h2v2h-2z"
    />
  </svg>
);

/** The open/close chevron at a row's end. */
export const chevron = (
  <span className={w.chevron} aria-hidden="true">
    <svg viewBox="0 0 7 4" shapeRendering="crispEdges">
      <path
        fill="currentColor"
        d="M0 0h1v1h-1zM6 0h1v1h-1zM1 1h1v1h-1zM5 1h1v1h-1zM2 2h1v1h-1zM4 2h1v1h-1zM3 3h1v1h-1z"
      />
    </svg>
  </span>
);

/** The pixel clock before an opened row's comes-back line. */
export const clockIcon = (
  <svg viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
    <path
      fill="currentColor"
      d="M2 0h4v1h-4zM1 1h1v1h-1zM6 1h1v1h-1zM0 2h1v4h-1zM7 2h1v4h-1zM1 6h1v1h-1zM6 6h1v1h-1zM2 7h4v1h-4zM3 2h1v3h-1zM4 4h2v1h-2z"
    />
  </svg>
);
