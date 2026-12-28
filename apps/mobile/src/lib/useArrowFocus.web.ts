import { arrowTarget } from "@fluency-arcade/core/lib/arrowFocus";
import { type ComponentRef, type RefObject, useEffect } from "react";
import type { View } from "react-native";

/** What react-native-web makes of a `Pressable` that isn't disabled, a `Text` with the role `button`, and links; and every radio button that isn't, as Tab may stop only on the picked one. */
const CONTROLS =
  '[tabindex="0"], [role="radio"]:not([aria-disabled="true"]), a[href], button:not(:disabled, [tabindex="-1"])';

/**
 * The arrow keys move focus between the tiles or choices inside `container`,
 * by where they sit on screen (core's `arrowTarget`), as the website's
 * `useArrowFocus`. Landing on a radio button picks it, as a browser's own do.
 */
export function useArrowFocus(
  container: RefObject<ComponentRef<typeof View> | null>,
) {
  useEffect(() => {
    // On the document, so it runs after a control's own keys and before `useKey`'s, on window.
    const onKey = (e: KeyboardEvent) => {
      // react-native-web's ref is the browser's own element.
      const inside = container.current as HTMLElement | null;
      const { target } = e;

      if (
        !e.key.startsWith("Arrow") ||
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        !(target instanceof Node) ||
        !inside?.contains(target)
      ) {
        return;
      }

      const items = Array.from(
        inside.querySelectorAll<HTMLElement>(CONTROLS),
      ).filter(
        (el) =>
          el.getClientRects().length > 0 && !el.closest('[aria-hidden="true"]'),
      );
      const here = items.find((el) => el.contains(target));

      if (!here) {
        return;
      }

      // Even at the edge, so the page doesn't scroll under the controls.
      e.preventDefault();

      const next = arrowTarget(
        e.key,
        here.getBoundingClientRect(),
        items
          .filter((el) => el !== here)
          .map((el) => ({ item: el, box: el.getBoundingClientRect() })),
      );

      next?.focus();

      if (next?.role === "radio") {
        next.click();
      }
    };

    document.addEventListener("keydown", onKey);

    return () => document.removeEventListener("keydown", onKey);
  }, [container]);
}
