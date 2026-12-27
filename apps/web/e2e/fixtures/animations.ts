import type { Locator } from "@playwright/test";

/** Waits for the element's own running animations to end, not its children's. */
export const animationsEnded = (element: Locator) =>
  element.evaluate((el) =>
    Promise.all(el.getAnimations().map((a) => a.finished)),
  );
