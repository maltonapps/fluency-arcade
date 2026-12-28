import type { ComponentRef, RefObject } from "react";
import type { View } from "react-native";

/** The arrow keys move focus between the controls inside `container` in a browser (`useArrowFocus.web.ts`); a phone's screens take no keys. */
export const useArrowFocus = (
  _container: RefObject<ComponentRef<typeof View> | null>,
) => undefined;
