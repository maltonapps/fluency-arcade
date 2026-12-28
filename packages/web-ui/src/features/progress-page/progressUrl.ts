import type { ShownBreakdown } from "@fluency-arcade/core/features/progress-page/breakdown";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";

/** The Progress page's address; 4 WEEKS and SKILL, the defaults, are left out. */
export function progressHref(
  window: ProgressWindow,
  by: ShownBreakdown = "skill",
) {
  const query = new URLSearchParams([
    ...(window === "4w" ? [] : [["window", window]]),
    ...(by === "skill" ? [] : [["by", by]]),
  ]).toString();

  return query ? `/wordbook/progress?${query}` : "/wordbook/progress";
}
