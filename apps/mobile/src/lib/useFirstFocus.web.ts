import { type ComponentRef, type RefObject, useEffect, useRef } from "react";
import type { View } from "react-native";

/** Something still on screen has the focus: a box being typed in, say. A disabled control (a tile just picked) has let go of it. */
const focusTaken = () => {
  const { activeElement: active } = document;

  return (
    active !== null &&
    active !== document.body &&
    !active.matches(":disabled") &&
    active.getClientRects().length > 0
  );
};

/** The ref of the control a screen's keys start on: it takes focus as it shows, or once it is `ready`, unless something else has it. */
export function useFirstFocus(
  ready = true,
): RefObject<ComponentRef<typeof View> | null> {
  const ref = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (ready && !focusTaken()) {
      // react-native-web's ref is the browser's own element.
      (ref.current as HTMLElement | null)?.focus({ preventScroll: true });
    }
  }, [ready]);

  return ref;
}
