import type { ComponentRef, RefObject } from "react";
import type { View } from "react-native";

/** TOPICS YOU KNOW?'s Enter and Escape, for a browser (`useCheckKeys.web.ts`); a phone's screens take no keys. */
export const useCheckKeys = (
  _tiles: RefObject<ComponentRef<typeof View> | null>,
  _onCheck: () => void,
  _onSkip: () => void,
) => undefined;
