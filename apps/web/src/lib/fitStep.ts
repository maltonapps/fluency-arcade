/** What picking a step needs of an element: its `--fit`, and the measuring mark. */
interface FitElement {
  style: Pick<CSSStyleDeclaration, "setProperty">;
  toggleAttribute: (name: string, force?: boolean) => boolean;
}

/**
 * Tries each step, largest first, as every element's `--fit`, and keeps the
 * first at which `fits()` passes; falls back to the last. While measuring,
 * each element carries `data-fitting`, which hides the focus corners in and
 * under it (`packages/web-ui/src/globals.css`): they reach past the control, so a focused
 * answer would otherwise never fit and drop to the smallest step.
 */
export function pickFitStep(
  els: readonly FitElement[],
  steps: readonly number[],
  fits: () => boolean,
): number {
  let chosen = steps[steps.length - 1];

  for (const el of els) {
    el.toggleAttribute("data-fitting", true);
  }

  for (const step of steps) {
    for (const el of els) {
      el.style.setProperty("--fit", String(step));
    }

    if (fits()) {
      chosen = step;
      break;
    }
  }

  for (const el of els) {
    el.style.setProperty("--fit", String(chosen));
    el.toggleAttribute("data-fitting", false);
  }

  return chosen;
}
