import type { ComponentRef, RefObject } from "react";
import type { View } from "react-native";

import { useFirstFocus } from "@/lib/useFirstFocus";
import { useKey } from "@/lib/useKey";

/** START takes focus as it shows, and once it stops waiting (`held`), and Enter presses it where nothing else has focus. */
export function useStartFocus(
  onStart: () => void,
  held = false,
): RefObject<ComponentRef<typeof View> | null> {
  useKey("Enter", onStart, !held);

  return useFirstFocus(!held);
}
