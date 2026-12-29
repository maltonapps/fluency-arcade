import { useIsFocused } from "expo-router";
import { useEffectEvent, useLayoutEffect } from "react";

/** Where a key belongs to something else: typing. */
const OWNS_KEYS = "input, textarea, select";
/** An open dialog or menu, which has the keys wherever the focus is: a click on its text leaves it on the page. */
const OPEN = '[role="dialog"], [role="menu"]';
/** The keys that press the control that has focus, which has them too. */
const PRESSES = ["Enter", " "];
const OWNS_PRESS = `${OWNS_KEYS}, button, a, [role="button"], [role="link"]`;

function ownedElsewhere(e: KeyboardEvent) {
  return (
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.repeat ||
    e.defaultPrevented ||
    document.querySelector(OPEN) !== null ||
    (e.target instanceof Element &&
      e.target.closest(PRESSES.includes(e.key) ? OWNS_PRESS : OWNS_KEYS) !==
        null)
  );
}

/**
 * Runs `onPress` when `key` is pressed while `enabled`, unless the press
 * belongs to something else (the browser's own shortcuts, typing, an open
 * dialog). Only on the screen shown: the stack keeps the ones under it. An
 * `inner` part's key goes before the same key of the page around it (SKIP's
 * Escape before BACK's).
 */
export function useKey(
  key: string,
  onPress: () => void,
  enabled = true,
  inner = false,
) {
  const listens = useIsFocused() && enabled;
  const press = useEffectEvent(onPress);

  // A layout effect, so it listens from the commit that shows the control: a
  // passive one runs after paint, and a key pressed in between is lost (#1199).
  useLayoutEffect(() => {
    if (!listens) {
      return;
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === key && !ownedElsewhere(e)) {
        e.preventDefault();
        press();
      }
    };

    // The document hears a key before the window does.
    const on: EventTarget = inner ? document : window;
    const listener = onKey as EventListener;

    on.addEventListener("keydown", listener);

    return () => on.removeEventListener("keydown", listener);
  }, [listens, key, inner]);
}
