import type { SavedGame } from "@fluency-arcade/core/features/duel/gameSave";
import { type RefObject, useEffect } from "react";

/** Once a game is saved TRY AGAIN is gone: focus it held goes to the first of game over's `actions`. */
export function useFocusAfterSave(
  save: SavedGame["save"],
  actions: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (save === "done" && document.activeElement === document.body) {
      actions.current
        ?.querySelector<HTMLElement>("a, button")
        ?.focus({ preventScroll: true });
    }
  }, [save, actions]);
}
