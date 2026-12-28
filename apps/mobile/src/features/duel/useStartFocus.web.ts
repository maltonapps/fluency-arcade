import { type ComponentRef, type RefObject, useEffect, useRef } from "react";
import type { View } from "react-native";

import { useKey } from "@/lib/useKey";

/** START takes focus as it shows, and once it stops waiting (`held`), and Enter presses it where nothing else has focus. */
export function useStartFocus(
  onStart: () => void,
  held = false,
): RefObject<ComponentRef<typeof View> | null> {
  const ref = useRef<ComponentRef<typeof View>>(null);

  useKey("Enter", onStart, !held);

  useEffect(() => {
    if (!held) {
      // react-native-web's ref is the browser's own element.
      (ref.current as HTMLElement | null)?.focus({ preventScroll: true });
    }
  }, [held]);

  return ref;
}
