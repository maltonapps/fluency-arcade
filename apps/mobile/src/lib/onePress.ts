import type { GestureResponderEvent } from "react-native";

/** Runs `action` for one press; only a browser counts a double-click's presses (`onePress.web.ts`). */
export const onePress =
  (action: () => void) => (_press?: GestureResponderEvent) => {
    action();
  };
