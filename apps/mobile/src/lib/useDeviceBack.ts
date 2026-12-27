import { useIsFocused } from "expo-router";
import { useEffect, useEffectEvent } from "react";
import { BackHandler } from "react-native";

/**
 * Android's back, button and gesture, runs `onBack` in place of leaving the
 * screen while `active`. Only while the screen is the one shown: the stack
 * keeps the screens underneath mounted, and one of those would take the
 * press meant for the screen on top (#1397). iPhone has no such button, so
 * nothing happens there.
 */
export function useDeviceBack(active: boolean, onBack: () => void) {
  const focused = useIsFocused();
  const listens = active && focused;
  const onPress = useEffectEvent(onBack);

  useEffect(() => {
    if (!listens) {
      return;
    }

    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onPress();

      return true;
    });

    return () => sub.remove();
  }, [listens]);
}
