/**
 * Unit tests for reading the Wordbook routes' JSON in the mobile app.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { appWordbookFromJson, wordStatsFromJson } from "./wordbookJson.ts";

const entry = (itemId: string) => ({
  itemId,
  kinds: [{ kind: "toTarget", right: 1, wrong: 2, timeouts: 1, run: 2 }],
  right: 1,
  misses: 3,
  timeouts: 1,
  firstSeenAt: "2026-12-01T10:00:00.000Z",
  lastMissedAt: "2026-12-06T10:00:00.000Z",
  averageMs: 2400,
});
const grouped = (itemId: string, label: unknown) => ({
  ...entry(itemId),
  label,
  lastAt: "2026-12-07T10:00:00.000Z",
  nextDue: "2026-12-09T08:00:00.000Z",
});
const answer = (over: Record<string, unknown> = {}) => ({
  book: {
    counts: { due: 1, learning: 1, new: 1, solid: 1 },
    tomorrow: 2,
    groups: {
      due: [
        grouped("d1", {
          label: "due",
          recall: 0.6,
          missedAt: "2026-12-06T10:00:00.000Z",
        }),
      ],
      learning: [
        grouped("l1", { label: "learning", due: "2026-12-10T10:00:00.000Z" }),
      ],
      new: [grouped("n1", { label: "new", answers: 2 })],
      solid: [grouped("s1", { label: "solid", stability: 30 })],
    },
    whole: true,
    at: "2026-12-08T10:00:00.000Z",
  },
  boards: {
    weeks: [
      { solid: 1, right: null },
      { solid: 2, right: 0.8 },
    ],
    today: {
      due: [
        { itemId: "d1", recall: 0.6, missKind: "gap" },
        { itemId: "d2", recall: 0.7, missKind: null },
      ],
      answerMs: 2400,
      trouble: [{ itemId: "t1", right: 2, total: 9, missedLast: 3 }],
      weakTopic: { topic: "food", solid: 31, total: 44 },
      weakWay: { way: "toTarget", right: 48, rest: 71 },
      mixedUp: { itemIds: ["m1", "m2"], times: 4 },
      slow: { count: 12, slowest: { itemId: "s1", typicalMs: 4200 } },
    },
  },
  missed: 12,
  ...over,
});

describe("appWordbookFromJson", () => {
  it("reads the groups and the boards, their days back as dates", () => {
    const read = appWordbookFromJson(answer());

    assert.ok(read);
    assert.deepEqual(read.book.at, new Date("2026-12-08T10:00:00.000Z"));
    assert.equal(read.book.whole, true);
    assert.equal(read.book.counts.solid, 1);
    assert.equal(read.book.tomorrow, 2);

    const due = read.book.groups.due.at(0);

    assert.ok(due);
    assert.deepEqual(due.lastAt, new Date("2026-12-07T10:00:00.000Z"));
    assert.deepEqual(due.nextDue, new Date("2026-12-09T08:00:00.000Z"));
    // An entry sent without `studied` (an older server) was never studied.
    assert.equal(due.studied, false);
    assert.deepEqual(due.firstSeenAt, new Date("2026-12-01T10:00:00.000Z"));
    assert.deepEqual(due.label, {
      label: "due",
      recall: 0.6,
      missedAt: new Date("2026-12-06T10:00:00.000Z"),
    });
    assert.deepEqual(read.book.groups.learning.at(0)?.label, {
      label: "learning",
      due: new Date("2026-12-10T10:00:00.000Z"),
    });
    assert.deepEqual(read.boards.weeks.at(0), { solid: 1, right: null });
    assert.equal(read.missed, 12);
    assert.ok(read.boards.today);
    assert.deepEqual(read.boards.today.due.at(1), {
      itemId: "d2",
      recall: 0.7,
      missKind: null,
    });
    assert.equal(read.boards.today.answerMs, 2400);
    assert.deepEqual(read.boards.today.trouble, [
      { itemId: "t1", right: 2, total: 9, missedLast: 3 },
    ]);
    assert.deepEqual(read.boards.today.weakTopic, {
      topic: "food",
      solid: 31,
      total: 44,
    });
    assert.deepEqual(read.boards.today.weakWay, {
      way: "toTarget",
      right: 48,
      rest: 71,
    });
  });

  it("reads a weak way sent null, missing (a server from before #1211) or unknown (a later release's) as none", () => {
    const base = answer();
    const before: Record<string, unknown> = { ...base.boards.today };

    delete before.weakWay;

    for (const today of [
      { ...before, weakWay: null },
      before,
      { ...before, weakWay: { way: "matching", right: 10, rest: 90 } },
      { ...before, weakWay: { way: "toTarget", right: 140, rest: 90 } },
    ]) {
      const read = appWordbookFromJson({
        ...base,
        boards: { ...base.boards, today },
      });

      assert.ok(read?.boards.today);
      assert.equal(read.boards.today.weakWay, null);
    }
  });

  it("reads MIXED UP's pair and RIGHT BUT SLOW's count and slowest word", () => {
    const today = appWordbookFromJson(answer())?.boards.today;

    assert.ok(today);
    assert.deepEqual(today.mixedUp, {
      itemIds: ["m1", "m2"],
      times: 4,
    });
    assert.deepEqual(today.slow, {
      count: 12,
      slowest: { itemId: "s1", typicalMs: 4200 },
    });
  });

  it("reads MIXED UP and RIGHT BUT SLOW sent null, missing (a server from before #1212) or in another shape as none", () => {
    const base = answer();
    const before: Record<string, unknown> = { ...base.boards.today };

    delete before.mixedUp;
    delete before.slow;

    for (const today of [
      { ...before, mixedUp: null, slow: null },
      before,
      {
        ...before,
        mixedUp: { itemIds: ["m1"], times: 4 },
        slow: { count: 12, slowest: { itemId: "s1", typicalMs: "slow" } },
      },
    ]) {
      const read = appWordbookFromJson({
        ...base,
        boards: { ...base.boards, today },
      });

      assert.ok(read?.boards.today);
      assert.equal(read.boards.today.mixedUp, null);
      assert.equal(read.boards.today.slow, null);
    }
  });

  it("keeps a DUE item never missed, and boards for a new account", () => {
    const base = answer();
    const read = appWordbookFromJson({
      ...base,
      book: {
        ...base.book,
        groups: {
          ...base.book.groups,
          due: [grouped("d1", { label: "due", recall: 0.6, missedAt: null })],
        },
      },
      boards: { weeks: [], today: null },
    });

    assert.ok(read);
    assert.deepEqual(read.book.groups.due.at(0)?.label, {
      label: "due",
      recall: 0.6,
      missedAt: null,
    });
    assert.equal(read.boards.today, null);
  });

  it("reads no missed count from an older server's answer", () => {
    const older: Record<string, unknown> = answer();

    delete older.missed;

    assert.equal(appWordbookFromJson(older)?.missed, null);
  });

  it("refuses an answer whose groups or boards don't read", () => {
    const base = answer();

    assert.equal(appWordbookFromJson(null), null);
    assert.equal(appWordbookFromJson({ book: base.book }), null);
    assert.equal(
      appWordbookFromJson({
        ...base,
        book: {
          ...base.book,
          groups: { ...base.book.groups, new: [grouped("n1", { label: "x" })] },
        },
      }),
      null,
    );
    assert.equal(
      appWordbookFromJson({ ...base, book: { ...base.book, at: "soon" } }),
      null,
    );
    assert.equal(
      appWordbookFromJson({ ...base, book: { ...base.book, tomorrow: "2" } }),
      null,
    );
    assert.equal(
      appWordbookFromJson({
        ...base,
        book: {
          ...base.book,
          groups: {
            ...base.book.groups,
            new: [
              { ...grouped("n1", { label: "new", answers: 2 }), nextDue: 1 },
            ],
          },
        },
      }),
      null,
    );
    assert.equal(
      appWordbookFromJson({
        ...base,
        boards: {
          ...base.boards,
          today: {
            ...base.boards.today,
            due: [{ itemId: "d1", recall: 0.6, missKind: "typing" }],
          },
        },
      }),
      null,
    );
    assert.equal(
      appWordbookFromJson({
        ...base,
        boards: {
          ...base.boards,
          today: {
            ...base.boards.today,
            trouble: [{ itemId: "t1", right: 2, total: "9", missedLast: 3 }],
          },
        },
      }),
      null,
    );
    assert.equal(
      appWordbookFromJson({
        ...base,
        boards: {
          ...base.boards,
          today: {
            ...base.boards.today,
            weakTopic: { topic: "nonsense", solid: 1, total: 20 },
          },
        },
      }),
      null,
    );
    assert.equal(
      appWordbookFromJson({
        ...base,
        boards: { ...base.boards, today: { due: [], trouble: [] } },
      }),
      null,
    );
    // An older server's focus and weak spot, with no `today`.
    assert.equal(
      appWordbookFromJson({
        ...base,
        boards: { weeks: [], weak: null, focus: null },
      }),
      null,
    );
  });
});

const SQUARE = {
  at: "2026-12-04T10:00:00.000Z",
  minigame: "word-strike",
  direction: "toBase",
  outcome: "correct",
  answerMs: 1600,
};
const LANE_GAME = {
  minigame: "word-strike",
  direction: "toBase",
  right: 8,
  total: 10,
  weak: false,
  typicalMs: 1750.5,
  slots: [
    { typicalMs: null, misses: 2 },
    { typicalMs: 1600, misses: 0 },
  ],
};
const stats = (more: Record<string, unknown> = {}) => ({
  rightInARow: 2,
  recall: 0.52,
  right: 9,
  total: 14,
  firstSeenAt: "2026-11-21T09:00:00.000Z",
  label: "learning",
  answers: [SQUARE, { ...SQUARE, outcome: "timeout", answerMs: null }],
  lanes: {
    at: "2026-12-08T10:00:00.000Z",
    firstDay: "2026-11-18T10:00:00.000Z",
    games: [LANE_GAME],
  },
  ...more,
});

describe("wordStatsFromJson", () => {
  it("reads the route's stats, its days back as dates", () => {
    const read = wordStatsFromJson(stats());

    assert.ok(read);
    assert.equal(read.rightInARow, 2);
    assert.equal(read.recall, 0.52);
    assert.equal(read.right, 9);
    assert.equal(read.total, 14);
    assert.equal(read.label, "learning");
    assert.deepEqual(read.firstSeenAt, new Date("2026-11-21T09:00:00.000Z"));
    assert.deepEqual(read.answers, [
      { ...SQUARE, at: new Date("2026-12-04T10:00:00.000Z") },
      {
        ...SQUARE,
        at: new Date("2026-12-04T10:00:00.000Z"),
        outcome: "timeout",
        answerMs: null,
      },
    ]);
    assert.deepEqual(read.lanes, {
      at: new Date("2026-12-08T10:00:00.000Z"),
      firstDay: new Date("2026-11-18T10:00:00.000Z"),
      games: [LANE_GAME],
    });
  });

  it("takes stats with no recall or label", () => {
    const read = wordStatsFromJson(stats({ recall: null, label: null }));

    assert.equal(read?.recall, null);
    assert.equal(read.label, null);
  });

  it("refuses anything else", () => {
    const withAnswer = (answer: Record<string, unknown>) =>
      stats({ answers: [answer] });
    const withLanes = (lanes: Record<string, unknown>) =>
      stats({ lanes: { ...stats().lanes, ...lanes } });

    for (const v of [
      null,
      "stats",
      {},
      stats({ rightInARow: "2" }),
      stats({ recall: "half" }),
      stats({ right: null }),
      stats({ firstSeenAt: "not a day" }),
      stats({ label: "weak" }),
      stats({ answers: null }),
      withAnswer({ ...SQUARE, at: "not a day" }),
      withAnswer({ ...SQUARE, minigame: 7 }),
      withAnswer({ ...SQUARE, outcome: "maybe" }),
      withAnswer({ ...SQUARE, answerMs: "quick" }),
      stats({ lanes: null }),
      withLanes({ firstDay: "not a day" }),
      withLanes({ games: [{ ...LANE_GAME, typicalMs: "quick" }] }),
      withLanes({ games: [{ ...LANE_GAME, weak: 1 }] }),
      withLanes({ games: [{ ...LANE_GAME, slots: [{ typicalMs: null }] }] }),
    ]) {
      assert.equal(wordStatsFromJson(v), null);
    }
  });
});

describe("premium parts locked", () => {
  it("reads which findings a free account sees locked", () => {
    const base = answer();
    const today = { ...base.boards.today, weakTopic: null };
    const read = (locked: unknown) =>
      appWordbookFromJson({
        ...base,
        boards: { ...base.boards, today: { ...today, locked } },
      })?.boards.today;

    assert.deepEqual(
      read({ trouble: 4, spots: ["weakTopic", "slow"] })?.locked,
      {
        trouble: 4,
        spots: ["weakTopic", "slow"],
      },
    );
    // A part a later release adds is left out, and an unreadable lock is none.
    assert.deepEqual(read({ trouble: 0, spots: ["later", "slow"] })?.locked, {
      trouble: 0,
      spots: ["slow"],
    });
    assert.equal(read("yes")?.locked, undefined);
    assert.equal(read(undefined)?.locked, undefined);
  });

  it("reads the games of a locked BY GAME", () => {
    const stats = {
      rightInARow: 1,
      recall: 0.5,
      right: 2,
      total: 3,
      firstSeenAt: "2026-12-01T10:00:00.000Z",
      label: "learning",
      answers: [],
      lanes: {
        at: "2026-12-08T10:00:00.000Z",
        firstDay: "2026-12-01T10:00:00.000Z",
        games: [],
      },
    };
    const games = [
      { minigame: "word-strike", direction: "toBase" },
      { minigame: "gap-guard", direction: null },
    ];

    assert.deepEqual(
      wordStatsFromJson({ ...stats, locked: { games } })?.locked,
      { games },
    );
    assert.equal(wordStatsFromJson(stats)?.locked, undefined);
    assert.equal(
      wordStatsFromJson({ ...stats, locked: { games: [{}] } }),
      null,
    );
  });
});
