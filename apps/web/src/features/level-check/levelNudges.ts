import { LEVEL_CHECK, SETTING_KEYS } from "@fluency-arcade/core/config/game";

import { storedSetting } from "@fluency-arcade/web-ui/lib/storedSetting.ts";

/** "0" to "5": the counts the setting can hold. */
const COUNTS = Array.from({ length: LEVEL_CHECK.nudgeGames + 1 }, (_, n) =>
  String(n),
);

/**
 * How many solo game overs may still nudge the difficulty after a level
 * check (#769), kept in this browser like the difficulty itself (ADR 0011):
 * finishing a check sets it to `nudgeGames`, each such game over takes one.
 */
export const levelNudges = storedSetting<string>(
  SETTING_KEYS.levelNudges,
  COUNTS,
  "0",
);
