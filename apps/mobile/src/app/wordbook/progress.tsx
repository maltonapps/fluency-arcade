import { SHOWN_BREAKDOWNS } from "@fluency-arcade/core/features/progress-page/breakdown";
import {
  namesPremium,
  readBy,
  readWindow,
} from "@fluency-arcade/core/features/progress-page/progressParams";
import { Redirect, useLocalSearchParams } from "expo-router";

import { ProgressPage } from "@/features/progress-page/ProgressPage";
import { useSettings } from "@/features/settings/SettingsProvider";

/** The window switch's and the breakdown switch's route params, 4 WEEKS and SKILL when missing. */
type Params = Partial<Record<"window" | "by", string | string[]>>;

/**
 * The Progress page (#606) for the chosen language, opened from the
 * Wordbook's ALL PROGRESS; the window is the route's `window` param and
 * BREAKDOWN's switch its `by` param (#1055), so back keeps both.
 */
export default function ProgressRoute() {
  const params = useLocalSearchParams<Params>();
  const { packId } = useSettings();

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return (
    <ProgressPage
      packId={packId}
      window={readWindow(params)}
      by={readBy(params, SHOWN_BREAKDOWNS, "skill")}
      premium={namesPremium(params)}
    />
  );
}
