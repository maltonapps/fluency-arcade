import { type ComponentRef, type RefObject, useRef } from "react";
import type { View } from "react-native";

/** The ref of the control a screen's keys start on: in a browser it takes focus as it shows (`useFirstFocus.web.ts`); on a phone nothing does. */
export const useFirstFocus = (
  _ready = true,
): RefObject<ComponentRef<typeof View> | null> =>
  useRef<ComponentRef<typeof View>>(null);
