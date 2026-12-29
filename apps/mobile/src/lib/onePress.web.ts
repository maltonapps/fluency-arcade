import type { GestureResponderEvent } from "react-native";

/** Runs `action` but for a double-click's second click, which lands on whatever the first brought up in the same place. A key press always runs it. */
export const onePress =
  (action: () => void) => (press?: GestureResponderEvent) => {
    // react-native-web hands over the browser's own click.
    const click = press?.nativeEvent as unknown as UIEvent | undefined;

    if ((click?.detail ?? 0) > 1) {
      return;
    }

    action();
  };
