import {
  type ComponentRef,
  type RefObject,
  useEffect,
  useEffectEvent,
} from "react";
import type { View } from "react-native";

import { useKey } from "./useKey";

/** Enter is `onEnter` while `enabled`, on one of the controls in `group` too, where it would press the control. */
export function useGroupEnter(
  group: RefObject<ComponentRef<typeof View> | null>,
  onEnter: () => void,
  enabled = true,
) {
  const enter = useEffectEvent(onEnter);

  useKey("Enter", onEnter, enabled);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const onKey = (e: KeyboardEvent) => {
      // react-native-web's ref is the browser's own element.
      const inside = group.current as HTMLElement | null;

      if (
        e.key !== "Enter" ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        !(e.target instanceof Node) ||
        !inside?.contains(e.target)
      ) {
        return;
      }

      // Before the control hears it.
      e.preventDefault();
      e.stopPropagation();

      if (!e.repeat) {
        enter();
      }
    };

    window.addEventListener("keydown", onKey, { capture: true });

    return () =>
      window.removeEventListener("keydown", onKey, { capture: true });
  }, [group, enabled]);
}
