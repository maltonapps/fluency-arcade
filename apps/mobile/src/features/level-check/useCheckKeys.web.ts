import {
  type ComponentRef,
  type RefObject,
  useEffect,
  useEffectEvent,
} from "react";
import type { View } from "react-native";

import { useKey } from "@/lib/useKey";

/** Enter is CHECK, on one of the `tiles` too, where it would tap the tile, and Escape is SKIP, before a retake's BACK. */
export function useCheckKeys(
  tiles: RefObject<ComponentRef<typeof View> | null>,
  onCheck: () => void,
  onSkip: () => void,
) {
  const check = useEffectEvent(onCheck);

  useKey("Enter", onCheck);
  useKey("Escape", onSkip, true, true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // react-native-web's ref is the browser's own element.
      const group = tiles.current as HTMLElement | null;

      if (
        e.key !== "Enter" ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        !(e.target instanceof Node) ||
        !group?.contains(e.target)
      ) {
        return;
      }

      // Before the tile hears it.
      e.preventDefault();
      e.stopPropagation();

      if (!e.repeat) {
        check();
      }
    };

    window.addEventListener("keydown", onKey, { capture: true });

    return () =>
      window.removeEventListener("keydown", onKey, { capture: true });
  }, [tiles]);
}
