import type { Locator } from "@playwright/test";

/** Whether a button's words are all inside its edges, none cut short with "…". */
export const wordsInside = (button: Locator) =>
  button.evaluate((box) => {
    const edges = box.getBoundingClientRect();

    return Array.from(box.querySelectorAll("[lang]")).every((el) => {
      const range = document.createRange();

      range.selectNodeContents(el);

      const text = range.getBoundingClientRect();

      return (
        text.width > 0 &&
        text.left >= edges.left &&
        text.right <= edges.right &&
        text.top >= edges.top &&
        text.bottom <= edges.bottom &&
        // A text cut short holds more than it shows; one inside another text has no box of its own.
        (el.clientWidth === 0 ||
          (el.scrollWidth <= el.clientWidth + 1 &&
            el.scrollHeight <= el.clientHeight + 1))
      );
    });
  });

/** The smallest type in a button, in px, a word's reading counted. */
export const smallestType = (button: Locator) =>
  button.evaluate((box) =>
    Math.min(
      ...Array.from(box.querySelectorAll("[lang], [lang] *"), (el) =>
        Number.parseFloat(getComputedStyle(el).fontSize),
      ),
    ),
  );
