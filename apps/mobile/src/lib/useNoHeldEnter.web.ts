import { useIsFocused } from "expo-router";
import { useEffect } from "react";

/** A held Enter presses once: a browser repeats it, and each repeat would press what the last one brought up (the next question's first answer). */
export function useNoHeldEnter() {
  const listens = useIsFocused();

  useEffect(() => {
    if (!listens) {
      return;
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && e.repeat) {
        e.preventDefault();
      }
    };

    window.addEventListener("keydown", onKey, { capture: true });

    return () =>
      window.removeEventListener("keydown", onKey, { capture: true });
  }, [listens]);
}
