import { type ComponentRef, type RefObject, useRef } from "react";
import type { View } from "react-native";

/** START's ref: in a browser it takes focus, and Enter, as it shows (`useStartFocus.web.ts`); on a phone nothing does. */
export const useStartFocus = (
  _onStart: () => void,
  _held = false,
): RefObject<ComponentRef<typeof View> | null> =>
  useRef<ComponentRef<typeof View>>(null);
