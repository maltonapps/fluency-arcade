import { useRef } from "react";

import { pickFitStep } from "@/lib/fitStep";
import { type FitSteps, useFit } from "@/lib/useFitText";

/** Close together, so a long clue is only as small as it has to be. */
const FIT_STEPS_CLUE: FitSteps = [1, 0.94, 0.88, 0.82, 0.76, 0.7, 0.64, 0.58];

const holdsWidth = (el: HTMLElement) => el.scrollWidth <= el.clientWidth;
const holdsHeight = (el: HTMLElement) => el.scrollHeight <= el.clientHeight;

/**
 * Steps an order slip's row down until it holds its clue: first the meaning,
 * measured as if its word weren't there (`.meaning[data-fitting]`), so
 * finding the word never changes its size; then the word, in what the
 * meaning leaves. A desktop's clue takes no notice of `--fit`.
 */
export function useFitClue(deps: readonly unknown[]) {
  const meaningRef = useRef<HTMLSpanElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);

  useFit(() => {
    const meaning = meaningRef.current;
    const word = wordRef.current;
    const row = meaning?.parentElement;

    if (!meaning || !word || !row) {
      return;
    }

    pickFitStep(
      [meaning],
      FIT_STEPS_CLUE,
      () => holdsWidth(meaning) && holdsHeight(meaning),
    );
    // One line, whatever its size: only its width can be too much.
    pickFitStep(
      [word],
      FIT_STEPS_CLUE,
      () => holdsWidth(meaning) && holdsWidth(row),
    );
  }, deps);

  return { meaningRef, wordRef };
}
