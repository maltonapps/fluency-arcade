import type { ComponentRef, RefObject } from "react";
import type { View } from "react-native";

/** Enter over a group of tiles or answers, for a browser (`useGroupEnter.web.ts`); a phone's screens take no keys. */
export const useGroupEnter = (
  _group: RefObject<ComponentRef<typeof View> | null>,
  _onEnter: () => void,
  _enabled?: boolean,
) => undefined;
