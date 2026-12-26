import { type RefObject, useLayoutEffect } from "react";

import { pickFitStep } from "./fitStep.ts";

/** Multiplier steps tried largest to smallest; the last is the legibility floor. */
export type FitSteps = readonly number[];

export const FIT_STEPS_PROMPT: FitSteps = [1, 0.85, 0.72, 0.6, 0.5];
export const FIT_STEPS_BAND_WORD: FitSteps = [1, 0.85, 0.72, 0.6];
export const FIT_STEPS_CHOICE: FitSteps = [1, 0.85, 0.72, 0.6, 0.5];

/**
 * Shrinks one or more same-row text elements to the largest shared step (a
 * multiplier written to each element's `--fit` custom property, which each
 * element's own CSS font-size rule multiplies into its existing
 * `calc()`/`clamp()` expression) whose unwrapped width fits `availableWidth()`.
 * Pass several elements to size a row to one uniform step; pass one to size
 * it independently. Falls back to the smallest step, where normal wrapping
 * takes over as a last resort.
 *
 * Hand-rolled because CSS can't size text to its own width yet: container
 * query units scale with the box, not with how long the word is.
 */
export function useFitText(
  getElements: () => HTMLElement[],
  availableWidth: () => number,
  deps: readonly unknown[],
  steps: FitSteps = FIT_STEPS_PROMPT,
): void {
  useFit(() => {
    const els = getElements();

    if (els.length === 0) {
      return;
    }

    // Measured before any element is mutated below, so the trial below
    // can't corrupt its own yardstick.
    const target = availableWidth();

    if (!Number.isFinite(target) || target <= 0) {
      return;
    }

    for (const el of els) {
      el.style.whiteSpace = "nowrap";
    }

    pickFitStep(els, steps, () => els.every((el) => el.scrollWidth <= target));

    for (const el of els) {
      el.style.whiteSpace = "";
    }
  }, deps);
}

/**
 * Steps a box of fixed height down until its wrapped content fits it, by the
 * same `--fit` property, which the content inherits.
 */
export function useFitHeight(
  ref: RefObject<HTMLElement | null>,
  deps: readonly unknown[],
  steps: FitSteps = FIT_STEPS_PROMPT,
): void {
  useFit(() => {
    const el = ref.current;

    if (!el) {
      return;
    }

    pickFitStep([el], steps, () => el.scrollHeight <= el.clientHeight);
  }, deps);
}

/**
 * Measures on mount, on window resize, once the pack's runtime word font
 * finishes loading (a measurement against the fallback font can pick the
 * wrong step), and whenever `deps` changes. A layout effect that mutates the
 * DOM directly, so there is no visible flicker.
 */
export function useFit(fit: () => void, deps: readonly unknown[]): void {
  useLayoutEffect(() => {
    let cancelled = false;

    fit();
    window.addEventListener("resize", fit);

    if (document.fonts.status !== "loaded") {
      const fitOnceLoaded = async () => {
        await document.fonts.ready;

        if (!cancelled) {
          fit();
        }
      };

      void fitOnceLoaded();
    }

    return () => {
      cancelled = true;
      window.removeEventListener("resize", fit);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller's deps say when to measure again.
  }, deps);
}
