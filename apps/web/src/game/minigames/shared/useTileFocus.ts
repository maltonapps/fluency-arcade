import { useEffect, useRef } from "react";

import { useArrowFocus } from "@fluency-arcade/web-ui/lib/useArrowFocus.ts";

import type { ControlsProps } from "../../types";

/** Focuses the first tile still on the board that can be picked. */
const focusFirst = (grid: HTMLDivElement | null) =>
  grid
    ?.querySelector<HTMLButtonElement>("button:not([aria-disabled])")
    ?.focus({ preventScroll: true });

/**
 * Keeps keyboard focus on a Matching pairs board: back on the board when a new one is dealt or a right
 * pair leaves with the focused tile, and moved between the tiles still on the board by the arrow
 * keys (`useArrowFocus`).
 */
export function useTileFocus(
  phase: ControlsProps["phase"],
  /** The board's tiles: a new array is a new board. */
  tiles: readonly unknown[] | undefined,
  /** Changes when a pair leaves the board: the pairs animating. */
  animating: unknown,
) {
  const gridRef = useRef<HTMLDivElement>(null);

  // A new board while playing: if focus has left the grid, it goes back to the first tile on the board.
  useEffect(() => {
    if (
      phase === "playing" &&
      !gridRef.current?.contains(document.activeElement)
    ) {
      focusFirst(gridRef.current);
    }
  }, [phase, tiles]);
  // A right pair leaving can take the focused tile with it; focus elsewhere is left alone.
  useEffect(() => {
    if (phase === "playing" && document.activeElement === document.body) {
      focusFirst(gridRef.current);
    }
  }, [phase, animating]);

  useArrowFocus(gridRef, "button");

  return gridRef;
}
