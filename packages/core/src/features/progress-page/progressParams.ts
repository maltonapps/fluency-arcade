/** The Progress page's switches as an address names them: the web's `?window=` and `?by=`, the app's route params. */
import { type Breakdown, BREAKDOWNS } from "./breakdown.ts";
import { type ProgressWindow, WINDOWS } from "./progressSeries.ts";

type Params = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => [v].flat().at(0);

/** The window the address names (`window=3m`); 4 WEEKS when missing or unknown. */
export function readWindow(params: Params): ProgressWindow {
  const v = first(params.window);

  return WINDOWS.find((w) => w === v) ?? "4w";
}

/** The breakdown the address names (`by=prompt`), one of those `offers`; `fallback` when missing, unknown or not offered: SKILL on the Progress page, an old `by=game` link included, GAME on the breakdown route for the app builds already installed (#604). */
export function readBy<B extends Breakdown>(
  params: Params,
  offers: readonly B[],
  fallback: B,
): B {
  const v = first(params.by);

  return offers.find((b) => b === v) ?? fallback;
}

/** Whether the address names a part that is premium (#1435): a window past 4 WEEKS, or a breakdown (an old GAME link included). */
export function namesPremium(params: Params): boolean {
  const by = first(params.by);

  return readWindow(params) !== "4w" || BREAKDOWNS.some((b) => b === by);
}
