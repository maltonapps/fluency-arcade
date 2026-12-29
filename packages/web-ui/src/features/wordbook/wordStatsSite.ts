import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { StatsAnswer } from "@fluency-arcade/core/features/wordbook/wordHistory";

import type { ProgressSite } from "../progress-page/progressSite.ts";

/** What a website gives the word stats page it shows: the interface text, and its link to the page at another time range or other games. */
export type WordStatsSite = Pick<ProgressSite, "t" | "SwitchLink">;

/** One item's word stats page for an account, before it is cut to a time range (`wordSpeed`). */
export interface WordPageStats {
  /** The round log, newest first. */
  rounds: readonly StatsAnswer[];
  /** Right answers and all answers, all time. */
  right: number;
  total: number;
  label: Label;
  /** When it was last answered. */
  lastAt: Date;
  /** When this was read. */
  at: Date;
}
