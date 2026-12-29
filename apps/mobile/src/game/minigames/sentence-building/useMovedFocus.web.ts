import { useEffectEvent, useLayoutEffect } from "react";

import type { useMovedFocus as onPhone } from "./useMovedFocus";

/** Focuses `target` as the round starts and each time `placed` changes, before the next key can land. */
export const useMovedFocus: typeof onPhone = (target, placed, enabled) => {
  const focus = useEffectEvent(() => {
    // react-native-web's ref is the browser's own element.
    (target() as unknown as HTMLElement | null | undefined)?.focus({
      preventScroll: true,
    });
  });

  useLayoutEffect(() => {
    if (enabled) {
      focus();
    }
  }, [placed, enabled]);

  return undefined;
};
