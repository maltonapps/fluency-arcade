import { useEffect, useEffectEvent } from "react";

import { keyOwnedElsewhere } from "./keys.ts";

/**
 * Escape calls `onEscape` while `enabled`. Escape closes the innermost thing
 * first, so a menu, a dialog or a text field keeps it, and a key something
 * already used is left alone. A screen's BACK listens on window; something
 * open inside the screen (an open Wordbook row) passes `inner`, which listens
 * on the document, so it runs first and BACK waits for the next Escape.
 */
export function useEscape(
  onEscape: () => void,
  {
    enabled = true,
    inner = false,
  }: { enabled?: boolean; inner?: boolean } = {},
) {
  const run = useEffectEvent(onEscape);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const on = inner ? document : window;
    const onKey = (e: Event) => {
      if (
        !(e instanceof KeyboardEvent) ||
        e.key !== "Escape" ||
        keyOwnedElsewhere(e)
      ) {
        return;
      }

      e.preventDefault();
      run();
    };

    on.addEventListener("keydown", onKey);

    return () => on.removeEventListener("keydown", onKey);
  }, [enabled, inner]);
}
