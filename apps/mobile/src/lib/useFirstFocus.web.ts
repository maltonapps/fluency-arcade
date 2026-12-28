import { type ComponentRef, type RefObject, useEffect, useRef } from "react";
import type { View } from "react-native";

/** The ref of the control a screen's keys start on: it takes focus as it shows, or once it is `ready`. */
export function useFirstFocus(
  ready = true,
): RefObject<ComponentRef<typeof View> | null> {
  const ref = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (ready) {
      // react-native-web's ref is the browser's own element.
      (ref.current as HTMLElement | null)?.focus({ preventScroll: true });
    }
  }, [ready]);

  return ref;
}
