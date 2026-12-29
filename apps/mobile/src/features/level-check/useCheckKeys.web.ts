import type { ComponentRef, RefObject } from "react";
import type { View } from "react-native";

import { useGroupEnter } from "@/lib/useGroupEnter";
import { useKey } from "@/lib/useKey";

/** Enter is CHECK, on one of the `tiles` too, where it would tap the tile, and Escape is SKIP, before a retake's BACK. */
export function useCheckKeys(
  tiles: RefObject<ComponentRef<typeof View> | null>,
  onCheck: () => void,
  onSkip: () => void,
) {
  useGroupEnter(tiles, onCheck);
  useKey("Escape", onSkip, true, true);
}
