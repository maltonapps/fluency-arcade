import { useEffect } from "react";

import type { useTileFocus as onPhone } from "./useTileFocus";

/** Focuses the first tile still on the board. */
const focusFirst = (grid: HTMLElement | null) =>
  grid
    ?.querySelector<HTMLElement>("button:not(:disabled)")
    ?.focus({ preventScroll: true });

/** The website's `useTileFocus`: the first tile takes the focus on a new board, and when the focused tile leaves it. */
export const useTileFocus: typeof onPhone = (
  grid,
  { live, tiles, animating, columns },
) => {
  // A new board: focus that has left the last one goes to it.
  useEffect(() => {
    // react-native-web's ref is the browser's own element.
    const inside = grid.current as HTMLElement | null;

    if (live && !inside?.contains(document.activeElement)) {
      focusFirst(inside);
    }
  }, [grid, live, tiles]);

  // A right pair can take the focused tile with it, and a resize draws the rows afresh; focus elsewhere is left alone.
  useEffect(() => {
    if (live && document.activeElement === document.body) {
      focusFirst(grid.current as HTMLElement | null);
    }
  }, [grid, live, animating, columns]);

  return undefined;
};
