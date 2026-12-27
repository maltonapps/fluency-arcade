import type { PromptKind } from "../../game/types.ts";
import type { DueItem } from "./dueToday.ts";
import type { Label } from "./itemLabel.ts";
import type { MixedPair } from "./mixedUp.ts";
import type { ProgressWeek } from "./progressWeeks.ts";
import type { SlowWord } from "./slowWords.ts";
import type { SpeedGame, WordLanes } from "./speedLanes.ts";
import type { TroubleWord } from "./troubleWords.ts";
import type { WeakTopic } from "./weakestTopic.ts";
import type { WeakWay } from "./weakWay.ts";
import type { LabelledItem } from "./wordbookLabels.ts";
import type { StatsAnswer } from "./wordHistory.ts";

/** One item's totals for one prompt kind, and its run there. */
export type WordbookKind = {
  kind: PromptKind;
  right: number;
  wrong: number;
  timeouts: number;
  /** Misses in a row ending at the latest answer; a right answer resets it to 0. */
  run: number;
};

/** One item in the wordbook, from its item stats across prompt kinds. */
export type WordbookEntry = {
  itemId: string;
  /** In `PROMPT_KINDS` order; only kinds the item was asked in. */
  kinds: WordbookKind[];
  right: number;
  /** Wrong answers plus timeouts. */
  misses: number;
  timeouts: number;
  firstSeenAt: Date;
  lastMissedAt: Date | null;
  /** Mean time to answer across the item's rounds, timeouts left out; null if never answered. */
  averageMs: number | null;
};

/** What the round log adds when a wordbook row opens. */
export type WordbookDetail = {
  /** Right answers in a row, newest first, across prompt kinds: the STREAK. */
  rightInARow: number;
  /** The chance it is answered right now, 0 to 1 (`itemRecall`); null for an item only typed in Typing race, and after a miss. */
  recall: number | null;
  /** Right answers and all answers, all time. */
  right: number;
  total: number;
  firstSeenAt: Date;
  /** The item's label now; null for an item only typed in Typing race, which the Wordbook leaves out. */
  label: Label | null;
  /** The round log's answers the details are worked out from, newest first (up to `WORDBOOK.roundsRead`), which the mobile app's word stats page cuts to its range (`wordSpeed`). */
  answers: StatsAnswer[];
  /** BY GAME: one row per game and direction, most answers first, with its speed lanes over ALL TIME. */
  lanes: WordLanes;
  /** For a free account while premium is on sale (#1435): BY GAME and the word's own stats page are premium, so `answers` and the lanes' games are empty, and these are the games BY GAME names. */
  locked?: { games: Pick<SpeedGame, "minigame" | "direction">[] };
};

/** One item in the Wordbook's list: its item stats, with its label and when it was last answered. */
export type GroupedEntry = WordbookEntry & LabelledItem;

/** How many rows each label's group shows. */
export type Shown = Record<Label, number>;

/** The signed-in account's Wordbook in one pack: every item it has answered, grouped by label. */
export type WordbookGroups = {
  /** Every item in each label's group. */
  counts: Record<Label, number>;
  /** Every item not DUE now that comes due by this time tomorrow (`dueForecast`). */
  tomorrow: number;
  /** Each group's first rows in its order, as many as it shows; with `whole`, every one. */
  groups: Record<Label, GroupedEntry[]>;
  /** Whether `groups` holds every item (sent while the search or a filter is on, which the browser applies). */
  whole: boolean;
  /** When the labels were worked out, which their WHY lines count from. */
  at: Date;
};

/** WEAK SPOTS' parts, in the card's order. */
export const WEAK_SPOTS = ["weakTopic", "weakWay", "mixedUp", "slow"] as const;
export type WeakSpot = (typeof WEAK_SPOTS)[number];

/** The findings a free account sees locked (#1435): how many trouble words follow the first, and which weak spots were found. */
export type LockedFindings = { trouble: number; spots: WeakSpot[] };

/** What the rounds say to work on (#661), for PRACTISE and the Progress page's TROUBLE WORDS and WEAK SPOTS: the DUE items PRACTISE picks from, the average answer time, the trouble words, the weakest topic (#1033), the weak way (#592), and the words mixed up and slow (#1212). */
export type FocusToday = {
  /** Every DUE item, lowest recall chance first. */
  due: DueItem[];
  /** The account's average answer time (`answerTimeMs`). */
  answerMs: number;
  /** All time, every game and tier: they ignore the search and filters. */
  trouble: TroubleWord[];
  /** All time, every game and tier, like `trouble`; null when no topic is weakest (`weakestTopic`). */
  weakTopic: WeakTopic | null;
  /** The last 30 days, every game and tier, like `trouble`; null when no way is weak (`weakWay`). */
  weakWay: WeakWay | null;
  /** MIXED UP (#1212): the pair mixed up most over the last 30 days; null with none (`mixedUpPairs`). */
  mixedUp: MixedPair | null;
  /** RIGHT BUT SLOW (#1212): how many words are known but slow over the last 30 days, and the slowest; null with none (`slowWords`). */
  slow: SlowWords | null;
  /** For a free account while premium is on sale: what is left out above, as it is premium. */
  locked?: LockedFindings;
};

/** RIGHT BUT SLOW's row: the slow words' count and the slowest of them. */
export type SlowWords = { count: number; slowest: SlowWord };

/** What PROGRESS shows over the Wordbook's list besides the label counts the list has, and what the Progress page's findings do. */
export type WordbookBoards = {
  /** PROGRESS's weeks, oldest first; one in the account's first week. */
  weeks: ProgressWeek[];
  /** Null for a new account, with nothing answered outside Typing race. */
  today: FocusToday | null;
};

export type AppWordbook = {
  book: WordbookGroups;
  boards: WordbookBoards;
  /**
   * Items missed at least once in any prompt kind, Typing race's too: the
   * account menu's WORDBOOK count, as the web's (`readMissedCount`). Null
   * from an older server that didn't send it.
   */
  missed: number | null;
};
