import type { Locator } from "@playwright/test";

/**
 * Waits for the element's own running animations to end, not its children's.
 * One cut short by another (a row opened while it closes) counts as ended,
 * and the other is waited for.
 */
export const animationsEnded = (element: Locator) =>
  element.evaluate(async (el) => {
    const running = () =>
      el.getAnimations().filter((a) => a.playState === "running");

    for (let now = running(); now.length > 0; now = running()) {
      await Promise.allSettled(now.map((a) => a.finished));
    }
  });
