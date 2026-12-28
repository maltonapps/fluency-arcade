/**
 * The streak rule's cases, a late day's included (#1476): the one list both
 * `streakAfter` and the SQL that keeps a streak (`keepStreak`, in the browser
 * tests) are tested on, so the two can't drift. Days count from any one day,
 * 0 and earlier being before it.
 */
interface StreakCase {
  name: string;
  /** The streak kept before; null for a player's first daily. */
  kept: { lastDay: number; current: number } | null;
  /** The day of the daily just completed. */
  day: number;
  after: { lastDay: number; current: number };
}

export const STREAK_CASES: readonly StreakCase[] = [
  {
    name: "the first daily starts a streak",
    kept: null,
    day: 0,
    after: { lastDay: 0, current: 1 },
  },
  {
    name: "the day after the last one adds a day",
    kept: { lastDay: -1, current: 4 },
    day: 0,
    after: { lastDay: 0, current: 5 },
  },
  {
    name: "a missed day starts again at 1",
    kept: { lastDay: -2, current: 4 },
    day: 0,
    after: { lastDay: 0, current: 1 },
  },
  {
    name: "the same day again changes nothing",
    kept: { lastDay: 0, current: 4 },
    day: 0,
    after: { lastDay: 0, current: 4 },
  },
  {
    name: "a late day just before the run adds a day",
    kept: { lastDay: 0, current: 3 },
    day: -3,
    after: { lastDay: 0, current: 4 },
  },
  {
    name: "a late day just before a run of one adds a day",
    kept: { lastDay: 0, current: 1 },
    day: -1,
    after: { lastDay: 0, current: 2 },
  },
  {
    name: "a late day inside the run changes nothing",
    kept: { lastDay: 0, current: 3 },
    day: -2,
    after: { lastDay: 0, current: 3 },
  },
  {
    name: "a late day further back than the run changes nothing",
    kept: { lastDay: 0, current: 3 },
    day: -4,
    after: { lastDay: 0, current: 3 },
  },
];
