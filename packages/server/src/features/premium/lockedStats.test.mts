/**
 * Unit tests for the stats a free account sees locked (#1435): who sees the
 * locks, and that the premium figures are gone from what is sent.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  rightPlot,
  slowPlot,
  solidPlot,
  speedPlot,
  trendPlot,
} from "@fluency-arcade/core/features/progress-page/chartPlots";
import type { Progress } from "@fluency-arcade/core/features/progress-page/progressJson";
import { wordSpeed } from "@fluency-arcade/core/features/wordbook/speedLanes";
import type {
  FocusToday,
  WordbookDetail,
} from "@fluency-arcade/core/features/wordbook/wordbook";

import {
  lockBoards,
  lockDetail,
  lockProgress,
  statsLockReader,
  withoutTimes,
} from "./lockedStats.ts";

const NOW = new Date("2026-12-27T12:00:00Z");

/** The lock for an account with these answers, and how often its rounds were asked for. */
function reader(onSale: boolean, premium: boolean, answered: boolean) {
  const asked: unknown[] = [];
  const locked = statsLockReader({
    readPremium: () => Promise.resolve({ onSale, premium }),
    hasAnswered: (userId, packId) => {
      asked.push([userId, packId]);

      return Promise.resolve(answered);
    },
  });

  return { asked, locked };
}

describe("statsLockReader", () => {
  it("locks for a free account with answers in the pack", async () => {
    const { asked, locked } = reader(true, false, true);

    assert.equal(await locked("u1", "es-en"), true);
    assert.deepEqual(asked, [["u1", "es-en"]]);
  });

  it("locks nothing for an account with premium", async () => {
    assert.equal(await reader(true, true, true).locked("u1", "es-en"), false);
  });

  it("locks nothing for a new account, a guest or a pack that isn't one", async () => {
    assert.equal(await reader(true, false, false).locked("u1", "es-en"), false);
    assert.equal(await reader(true, false, true).locked(null, "es-en"), false);
    assert.equal(await reader(true, false, true).locked("u1", null), false);
  });

  it("locks nothing while premium isn't on sale, and asks for no rounds", async () => {
    const { asked, locked } = reader(false, false, true);

    assert.equal(await locked("u1", "es-en"), false);
    assert.deepEqual(asked, []);
  });
});

const figures = { right: 0.8, speedMs: 2411, tooSlow: 0.137 };
const PROGRESS: Progress = {
  series: {
    since: new Date("2026-10-02T09:00:00Z"),
    firstWeek: false,
    points: [
      { end: new Date("2026-12-26T12:00:00Z"), solid: 3, ...figures },
      { end: NOW, solid: 4, ...figures },
    ],
    solid: 4,
    solidChange: 2,
    window: figures,
    before: { right: 0.5, speedMs: 2622, tooSlow: 0.233 },
  },
  coverage: [{ tier: 1, size: 40, seen: 12, solid: 4 }],
};

describe("lockProgress", () => {
  it("keeps SOLID, RIGHT and PACK COVERAGE over 4 WEEKS, with no speed", () => {
    const { series, coverage, locked } = lockProgress(PROGRESS, "4w");

    assert.equal(locked, true);
    assert.deepEqual(coverage, PROGRESS.coverage);
    assert.deepEqual(series, {
      ...PROGRESS.series,
      points: [
        {
          end: new Date("2026-12-26T12:00:00Z"),
          solid: 3,
          right: 0.8,
          speedMs: null,
          tooSlow: null,
        },
        { end: NOW, solid: 4, right: 0.8, speedMs: null, tooSlow: null },
      ],
      window: { right: 0.8, speedMs: null, tooSlow: null },
      before: { right: 0.5, speedMs: null, tooSlow: null },
    });
  });

  it("sends no figure of a longer window, only what every window shows", () => {
    for (const window of ["3m", "all"] as const) {
      assert.deepEqual(lockProgress(PROGRESS, window).series, {
        since: PROGRESS.series.since,
        firstWeek: false,
        points: [],
        solid: 4,
        solidChange: null,
        window: { right: null, speedMs: null, tooSlow: null },
        before: null,
      });
    }
  });

  it("still draws in an app installed before the locks", () => {
    for (const window of ["4w", "3m", "all"] as const) {
      const { series } = lockProgress(PROGRESS, window);

      for (const plot of [solidPlot, rightPlot, speedPlot, slowPlot]) {
        assert.doesNotThrow(() =>
          trendPlot(window, series, "per day", plot, (key) => key, "en"),
        );
      }
    }
  });
});

const word = (itemId: string) => ({
  itemId,
  right: 1,
  total: 9,
  missedLast: 3,
});
const TODAY: FocusToday = {
  due: [{ itemId: "d1", recall: 0.6, missKind: null }],
  answerMs: 2411,
  trouble: [word("t1"), word("t2"), word("t3")],
  weakTopic: { topic: "food", solid: 31, total: 44 },
  weakWay: null,
  mixedUp: { itemIds: ["m1", "m2"], times: 4 },
  slow: { count: 12, slowest: { itemId: "s1", typicalMs: 4200 } },
};

describe("lockBoards", () => {
  const weeks = [{ solid: 2, right: 0.8 }];

  it("keeps the weeks, what is due and the first trouble word, and says what is locked", () => {
    assert.deepEqual(lockBoards({ weeks, today: TODAY }), {
      weeks,
      today: {
        due: TODAY.due,
        // The time an account with no answers has: the apps need one.
        answerMs: 5000,
        trouble: [word("t1")],
        weakTopic: null,
        weakWay: null,
        mixedUp: null,
        slow: null,
        locked: { trouble: 2, spots: ["weakTopic", "mixedUp", "slow"] },
      },
    });
  });

  it("locks no part there is nothing in", () => {
    const today = {
      ...TODAY,
      trouble: [],
      weakTopic: null,
      mixedUp: null,
      slow: null,
    };

    assert.deepEqual(lockBoards({ weeks, today }).today?.locked, {
      trouble: 0,
      spots: [],
    });
    assert.equal(lockBoards({ weeks, today: null }).today, null);
  });
});

describe("withoutTimes", () => {
  it("leaves each word's average time and too-slow count out of every group, the misses still adding up", () => {
    const entry = {
      itemId: "a",
      averageMs: 2411,
      misses: 6,
      timeouts: 3,
      kinds: [
        { kind: "toTarget", right: 4, wrong: 1, timeouts: 2, run: 0 },
        { kind: "gap", right: 1, wrong: 2, timeouts: 1, run: 1 },
      ],
    };
    const sent = {
      itemId: "a",
      averageMs: null,
      misses: 6,
      timeouts: 0,
      kinds: [
        { kind: "toTarget", right: 4, wrong: 3, timeouts: 0, run: 0 },
        { kind: "gap", right: 1, wrong: 3, timeouts: 0, run: 1 },
      ],
    };
    const groups = { due: [entry], learning: [], new: [], solid: [entry] };

    assert.deepEqual(withoutTimes({ groups, whole: true }), {
      groups: { due: [sent], learning: [], new: [], solid: [sent] },
      whole: true,
    });
  });
});

describe("lockDetail", () => {
  const game = {
    minigame: "word-strike",
    direction: "toBase" as const,
    right: 7,
    total: 11,
    weak: true,
    typicalMs: 1633,
    slots: [{ typicalMs: 1633, misses: 4 }],
  };
  const DETAIL: WordbookDetail = {
    rightInARow: 3,
    recall: 0.52,
    right: 9,
    total: 14,
    firstSeenAt: new Date("2026-11-21T09:00:00Z"),
    label: "learning",
    answers: [
      {
        at: NOW,
        minigame: "word-strike",
        direction: "toBase",
        outcome: "correct",
        answerMs: 1633,
      },
    ],
    lanes: { at: NOW, firstDay: NOW, games: [game] },
  };

  it("keeps the opened row's facts and names BY GAME's games, with no answers or times", () => {
    assert.deepEqual(lockDetail(DETAIL), {
      ...DETAIL,
      answers: [],
      lanes: { at: NOW, firstDay: NOW, games: [] },
      locked: { games: [{ minigame: "word-strike", direction: "toBase" }] },
    });
  });

  it("still opens the word's stats page in an app installed before the locks", () => {
    const { answers } = lockDetail(DETAIL);

    assert.deepEqual(wordSpeed(answers, "30d", NOW).games, []);
  });
});
