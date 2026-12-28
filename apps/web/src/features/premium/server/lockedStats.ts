/**
 * What a free account is sent of its stats while premium is on sale
 * (#1435): the pages and routes that answer with stats pass them through
 * here, so a locked figure never leaves the server. The reads behind them
 * keep returning every figure, as other server code needs them.
 */
import { WORDBOOK } from "@fluency-arcade/core/config/game";
import type { Premium } from "@fluency-arcade/core/features/premium/premium";
import type { Progress } from "@fluency-arcade/core/features/progress-page/progressJson";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import {
  type Label,
  LABELS,
} from "@fluency-arcade/core/features/wordbook/itemLabel";
import {
  WEAK_SPOTS,
  type WordbookBoards,
  type WordbookDetail,
} from "@fluency-arcade/core/features/wordbook/wordbook";

/**
 * Whether an account's premium stats are locked in a pack: a free account's,
 * once it has answered something there (Typing race aside, as the stats
 * count). Never while premium isn't on sale, nor for a guest, who has no
 * stats. The reads are passed in so it can be tested without a database
 * (`readStatsLock` passes the real ones).
 */
export function statsLockReader(deps: {
  readPremium: (userId: string) => Promise<Premium>;
  hasAnswered: (userId: string, packId: string) => Promise<boolean>;
}) {
  return async function readStatsLock(
    userId: string | null,
    packId: unknown,
  ): Promise<boolean> {
    if (userId === null || typeof packId !== "string") {
      return false;
    }

    const { onSale, premium } = await deps.readPremium(userId);

    return onSale && !premium && deps.hasAnswered(userId, packId);
  };
}

/** A stretch's figures with ANSWER SPEED and TOO SLOW left out, as with no answers. */
const withoutSpeed = <T extends { speedMs: unknown; tooSlow: unknown }>(
  figures: T,
) => ({ ...figures, speedMs: null, tooSlow: null });

/** The Progress page's figures without SPEED and TOO SLOW; of a window past 4 WEEKS, only what every window shows. */
export function lockProgress(
  { series, coverage }: Progress,
  window: ProgressWindow,
): Progress {
  const free =
    window === "4w"
      ? {
          points: series.points.map(withoutSpeed),
          solidChange: series.solidChange,
          window: withoutSpeed(series.window),
          before: series.before && withoutSpeed(series.before),
        }
      : {
          points: [],
          solidChange: null,
          window: { right: null, speedMs: null, tooSlow: null },
          before: null,
        };

  return { series: { ...series, ...free }, coverage, locked: true };
}

/** The Wordbook's boards with the first trouble word, and which of the rest and of WEAK SPOTS there is to unlock. */
export function lockBoards({ weeks, today }: WordbookBoards): WordbookBoards {
  if (!today) {
    return { weeks, today };
  }

  return {
    weeks,
    today: {
      due: today.due,
      // The apps need a time; this one is an account's with no answers.
      answerMs: WORDBOOK.answerTimeMs,
      trouble: today.trouble.slice(0, 1),
      weakTopic: null,
      weakWay: null,
      mixedUp: null,
      slow: null,
      locked: {
        trouble: Math.max(0, today.trouble.length - 1),
        spots: WEAK_SPOTS.filter((spot) => today[spot] !== null),
      },
    },
  };
}

/**
 * A Wordbook's rows without each word's average answer time and too-slow
 * count, which no Wordbook shows. Its too-slow answers are counted as wrong
 * ones, or the misses less the wrong answers would still tell them.
 */
export function withoutTimes<
  E extends {
    averageMs: number | null;
    timeouts: number;
    kinds: { wrong: number; timeouts: number }[];
  },
  B extends { groups: Record<Label, E[]> },
>(book: B): B {
  const groups = { ...book.groups };

  for (const label of LABELS) {
    groups[label] = groups[label].map((e) => ({
      ...e,
      averageMs: null,
      timeouts: 0,
      kinds: e.kinds.map((k) => ({
        ...k,
        wrong: k.wrong + k.timeouts,
        timeouts: 0,
      })),
    }));
  }

  return { ...book, groups };
}

/** An opened row's facts, with the names of BY GAME's games alone. */
export const lockDetail = (detail: WordbookDetail): WordbookDetail => ({
  ...detail,
  answers: [],
  lanes: { ...detail.lanes, games: [] },
  locked: {
    games: detail.lanes.games.map(({ minigame, direction }) => ({
      minigame,
      direction,
    })),
  },
});
