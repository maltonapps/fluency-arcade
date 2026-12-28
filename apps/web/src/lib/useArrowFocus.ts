import { arrowTarget } from "@fluency-arcade/core/lib/arrowFocus";
import { type RefObject, useEffect } from "react";

/** What the arrow keys move between, unless a screen names its own. */
const CONTROLS = "button, a[href]";

/**
 * Whether a control can take focus now: not disabled, and shown. A Radix
 * group's other items count too, though its roving focus leaves them out of Tab.
 */
const canFocus = (el: HTMLElement) =>
  !el.matches(":disabled") && el.getClientRects().length > 0;

/**
 * The arrow keys move focus between the controls inside `containerRef` by
 * where they sit on screen (`arrowTarget`): ← → along a row, ↑ ↓ along a
 * column, and a grid still works when CSS reflows it on a phone. Keys a
 * control already used (a Radix group's own arrows) and keys with Alt, Ctrl
 * or Meta held are left alone. The container is read at each key press, so
 * it may mount after the hook.
 * Hand-rolled because Radix's roving focus moves along one line only.
 */
export function useArrowFocus(
  containerRef: RefObject<HTMLElement | null>,
  controls = CONTROLS,
) {
  useEffect(() => {
    // On the document, so it runs after React's own handlers and before the
    // screen-wide keys on window (the Wordbook pager's ← →).
    const onKey = (e: KeyboardEvent) => {
      const container = containerRef.current;
      const target = e.target;

      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        !container ||
        !(target instanceof Node) ||
        !container.contains(target)
      ) {
        return;
      }

      const items = [
        ...container.querySelectorAll<HTMLElement>(controls),
      ].filter(canFocus);
      const here = items.find((el) => el.contains(target));

      if (!here || !e.key.startsWith("Arrow")) {
        return;
      }

      // Even at the edge, so the page doesn't scroll under the controls.
      e.preventDefault();
      arrowTarget(
        e.key,
        here.getBoundingClientRect(),
        items
          .filter((el) => el !== here)
          .map((el) => ({ item: el, box: el.getBoundingClientRect() })),
      )?.focus();
    };

    document.addEventListener("keydown", onKey);

    return () => document.removeEventListener("keydown", onKey);
  }, [containerRef, controls]);
}
