import type { ComponentRef } from "react";
import type { View } from "react-native";

/** Moves the keyboard's focus as words are placed, for a browser (`useMovedFocus.web.ts`); a phone's screens take no keys. */
export const useMovedFocus = (
  _target: () => ComponentRef<typeof View> | null | undefined,
  _placed: readonly number[],
  _enabled: boolean,
) => undefined;
