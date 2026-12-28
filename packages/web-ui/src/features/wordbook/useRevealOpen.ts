import { type AnimationEvent, useLayoutEffect, useRef, useState } from "react";

import { revealRow } from "./revealRow.ts";

import w from "./wordbook.module.css";

/**
 * An opened row grows inside the list's scroll box: if it won't fit where it
 * is, the list scrolls to show it, once, as its drawer mounts (its stats already
 * in). Never again, not when the open animation ends, so nothing
 * moves under the player's eyes. Its open animation plays once, when `pressed`: a page shown
 * again by BACK would replay it, and be too short to scroll to its old place.
 * Spread what it returns on the drawer.
 */
export function useRevealOpen(pressed: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [opening, setOpening] = useState(pressed);

  useLayoutEffect(() => {
    const drawer = ref.current;
    const row = drawer?.closest("li");
    const list = row?.closest(`.${w.list}`);
    const details = drawer?.querySelector(`.${w.details}`);
    const last = details?.lastElementChild;

    if (row && list && details && last) {
      // The drawer opens in steps from nothing, so measure where it will end:
      // its last part's bottom plus the details' own bottom padding.
      const top = row.getBoundingClientRect().top;
      const bottom =
        last.getBoundingClientRect().bottom +
        parseFloat(getComputedStyle(details).paddingBottom);

      revealRow(list, { top, height: bottom - top });
    }
  }, []);

  return {
    ref,
    className: opening ? `${w.drawer} ${w.opening}` : w.drawer,
    onAnimationEnd: (event: AnimationEvent) => {
      if (event.target === event.currentTarget) {
        setOpening(false);
      }
    },
  };
}
