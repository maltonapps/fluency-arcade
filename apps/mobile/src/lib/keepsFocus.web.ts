import type { MouseEvent } from "react";

/** For a control pressed mid-game: a mouse press on it leaves the cursor in the answer box. */
export const KEEPS_FOCUS = {
  onMouseDown: (e: MouseEvent) => {
    e.preventDefault();
  },
};
