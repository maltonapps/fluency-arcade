import { DIRECTIONS, SETTING_KEYS } from "@fluency-arcade/core/config/game";
import type { Direction } from "@fluency-arcade/core/game/types";

import { storedSetting } from "@fluency-arcade/web-ui/lib/storedSetting.ts";

/**
 * Study mode's direction, remembered in this browser (ADR 0011) apart from
 * the minigames' own: a first visit studies target → base, the target word
 * on the front, as board St58ADesk shows.
 */
export const studyDirection = storedSetting<Direction>(
  SETTING_KEYS.studyDirection,
  DIRECTIONS,
  "toBase",
);
