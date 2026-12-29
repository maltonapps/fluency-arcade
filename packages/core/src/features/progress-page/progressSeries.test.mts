/**
 * Unit tests for the Progress page's series (#596): one point per day, week
 * or month of the window since the first round, SOLID ITEMS, RIGHT ANSWERS
 * and SPEED at each, and the window's figures.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { TimedAnswerRow } from "../../game/fsrs/dueCards.ts";
import type { PromptKind, Reason } from "../../game/types.ts";
import { byItem, solidByItem } from "../wordbook/wordbookLabels.ts";
import {
  progressSeries,
  type ProgressWindow,
  rightChange,
} from "./progressSeries.ts";

const NOW = new Date("2026-12-08T12:00:00Z");
const DAY = 86_400_000;

const row = (
  itemId: string,
  daysAgo: number,
  outcome: Reason = "correct",
  promptKind: PromptKind = "toTarget",
  answerMs: number | null = outcome === "timeout" ? null : 2000,
): TimedAnswerRow => ({
  answerBy: null,
  itemId,
  promptKind,
  outcome,
  answerMs,
  at: new Date(NOW.getTime() - daysAgo * DAY),
});

const seriesOf = (rows: TimedAnswerRow[], window: ProgressWindow) =>
  progressSeries(rows, solidByItem(byItem(rows)), window, NOW);

describe("progressSeries: points", () => {
  it("is the first week, with nothing drawn, before the first round, Typing race aside", () => {
    const none = {
      since: null,
      firstWeek: true,
      points: [],
      solid: 0,
      solidChange: null,
      window: { right: null, speedMs: null, tooSlow: null },
      before: null,
    };

    assert.deepEqual(progressSeries([], solidByItem([]), "4w", NOW), none);
    assert.deepEqual(seriesOf([row("a", 1, "correct", "typing")], "4w"), none);
  });

  it("draws one point per day for 4 weeks, per week for 3 months, oldest first, ending now", () => {
    const rows = [row("a", 400)];
    const days = seriesOf(rows, "4w");
    const weeks = seriesOf(rows, "3m");

    assert.equal(days.points.length, 28);
    assert.equal(weeks.points.length, 13);
    assert.deepEqual(days.points.at(-1)?.end, NOW);
    assert.deepEqual(
      days.points.at(0)?.end,
      new Date(NOW.getTime() - 27 * DAY),
    );
    assert.deepEqual(
      weeks.points.at(-2)?.end,
      new Date(NOW.getTime() - 7 * DAY),
    );
  });

  it("draws ALL TIME by calendar month, from the first round's month to this one", () => {
    const series = seriesOf([row("a", 70)], "all");

    // 29 Sep to 8 Dec: September, October, November, December.
    assert.equal(series.points.length, 4);
    assert.deepEqual(
      series.points.at(0)?.end,
      new Date("2026-10-01T00:00:00Z"),
    );
    assert.deepEqual(series.points.at(-1)?.end, NOW);
  });

  it("draws only the time since the first round", () => {
    assert.equal(seriesOf([row("a", 9.5)], "4w").points.length, 10);
    assert.equal(seriesOf([row("a", 20)], "3m").points.length, 3);
  });

  it("gives the date of the first round, and the first week under 7 days in", () => {
    const young = seriesOf([row("a", 6.9), row("b", 2)], "4w");
    const older = seriesOf([row("a", 7.1)], "4w");

    assert.deepEqual(young.since, new Date(NOW.getTime() - 6.9 * DAY));
    assert.equal(young.firstWeek, true);
    assert.equal(older.firstWeek, false);
  });

  it("counts the items SOLID at each point, from the answers up to then", () => {
    // Two answers by 35 days ago (NEW then); SOLID now.
    const series = seriesOf(
      [60, 55, 30, 1].map((d) => row("s", d)),
      "3m",
    );

    assert.equal(series.points.at(0)?.solid, 0);
    assert.equal(series.points.at(-1)?.solid, 1);
    assert.equal(series.solid, 1);
  });

  it("gives each point's share right, wrong or too slow being a miss, null with no answers, Typing race aside", () => {
    const series = seriesOf(
      [
        row("a", 2.5, "wrong"),
        row("a", 2.5, "correct"),
        row("b", 0.5, "timeout"),
        row("c", 0.5, "correct"),
        row("c", 0.5, "correct"),
        row("d", 0.5, "wrong", "typing"),
      ],
      "4w",
    );

    assert.deepEqual(
      series.points.map((p) => p.right),
      [0.5, null, 2 / 3],
    );
  });

  it("gives each point's average time of right answers and its share too slow of all answers", () => {
    const series = seriesOf(
      [
        row("a", 1.5, "correct", "toTarget", 1000),
        row("b", 1.5, "correct", "gap", 3000),
        row("c", 1.5, "wrong", "toBase", 9000),
        row("d", 1.5, "timeout"),
        row("e", 0.5, "timeout"),
      ],
      "4w",
    );

    assert.deepEqual(
      series.points.map((p) => [p.speedMs, p.tooSlow]),
      [
        [2000, 0.25],
        [null, 1],
      ],
    );
  });
});

describe("progressSeries: the window's figures", () => {
  const rows = [
    // The 4 weeks before this window: 1 right of 2.
    row("a", 40, "correct", "toTarget", 4000),
    row("b", 35, "wrong"),
    // This window: 3 right of 4, one too slow.
    row("a", 10, "correct", "toTarget", 1000),
    row("b", 5, "correct", "toTarget", 2000),
    row("c", 3, "correct", "toTarget", 3000),
    row("d", 1, "timeout"),
    row("e", 1, "wrong", "typing"),
  ];

  it("gives the window's share right, speed and share too slow, and the same for the window before", () => {
    const series = seriesOf(rows, "4w");

    assert.deepEqual(series.window, {
      right: 0.75,
      speedMs: 2000,
      tooSlow: 0.25,
    });
    assert.deepEqual(series.before, {
      right: 0.5,
      speedMs: 4000,
      tooSlow: 0,
    });
  });

  it("counts an answer exactly on a window's start in the one before, and one at its end in it", () => {
    const { window, before, points } = seriesOf(
      [row("a", 40), row("a", 28, "wrong"), row("b", 7, "wrong"), row("c", 0)],
      "4w",
    );

    assert.equal(window.right, 0.5);
    assert.equal(before?.right, 0.5);
    // The day that ends 7 days ago, not the one that starts then.
    assert.deepEqual(
      points.slice(-8, -6).map((p) => p.right),
      [0, null],
    );
  });

  it("gives the change in SOLID ITEMS over the window", () => {
    // SOLID from 30 days ago on; 0 at the window's start, 1 now.
    const solid = [60, 55, 30, 1].map((d) => row("s", d));

    assert.equal(seriesOf(solid, "4w").solidChange, 0);
    assert.equal(seriesOf(solid, "3m").solidChange, 1);
  });

  it("has nothing before ALL TIME", () => {
    const series = seriesOf(rows, "all");

    assert.equal(series.before, null);
    assert.equal(series.solidChange, null);
    assert.equal(series.window.right, 4 / 6);
  });
});

describe("rightChange", () => {
  it("is this week's share right against last week's, in whole points as each reads", () => {
    assert.equal(
      rightChange({ solidChange: 0, right: 0.775, before: 0.904 }),
      -12,
    );
    assert.equal(rightChange({ solidChange: 0, right: 0.5, before: 0.5 }), 0);
  });

  it("is null when either week has no answers, or there is no week yet", () => {
    assert.equal(
      rightChange({ solidChange: 0, right: null, before: 0.5 }),
      null,
    );
    assert.equal(
      rightChange({ solidChange: 0, right: 0.5, before: null }),
      null,
    );
    assert.equal(rightChange(null), null);
  });
});
