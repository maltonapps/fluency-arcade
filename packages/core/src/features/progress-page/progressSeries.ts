/**
 * The Progress page's charts (#596): SOLID ITEMS, RIGHT ANSWERS and SPEED
 * over one window, worked out on read from the round log, with the items
 * the Wordbook labels SOLID (#590) counted at each point (`SolidAt`); nothing
 * is stored.
 */
import type { TimedAnswerRow } from "../../game/fsrs/dueCards.ts";
import type { SolidAt } from "../wordbook/wordbookLabels.ts";

/** The window switch: 4 WEEKS by day, 3 MONTHS by week, ALL TIME by month. */
export const WINDOWS = ["4w", "3m", "all"] as const;
export type ProgressWindow = (typeof WINDOWS)[number];

/** One point of the charts: the day, week or month ending at `end`. */
type ProgressPoint = {
  end: Date;
  /** Items SOLID at `end`. */
  solid: number;
  /** Share of answers right, 0 to 1; null with no answers. */
  right: number | null;
  /** Average time of right answers, in ms; null with none. */
  speedMs: number | null;
  /** Share of answers too slow, 0 to 1; null with no answers. */
  tooSlow: number | null;
};

/** A stretch's figures, each null with no answers (speed: no right answers). */
type ProgressFigures = Omit<ProgressPoint, "end" | "solid">;

export type ProgressSeries = {
  /** The account's first round in the pack; null before it. */
  since: Date | null;
  /** Under `FIRST_WEEK_MS` since the first round: the charts wait. */
  firstWeek: boolean;
  /** Oldest first, the one ending now last; none before the first round. */
  points: ProgressPoint[];
  /** Items SOLID now. */
  solid: number;
  /** The change in SOLID items since the window began; null for ALL TIME. */
  solidChange: number | null;
  /** The whole window's figures. */
  window: ProgressFigures;
  /** The same figures for as long again before the window; null for ALL TIME. */
  before: ProgressFigures | null;
};

const DAY_MS = 86_400_000;

/** A week: the first week's length and how far back a row's change looks. */
export const WEEK_MS = 7 * DAY_MS;
const FIRST_WEEK_MS = WEEK_MS;

/** Points each rolling window draws at most, and how long each is. */
const ROLLING = {
  "4w": { points: 28, ms: DAY_MS },
  "3m": { points: 13, ms: 7 * DAY_MS },
} as const;

/** Where each point starts and ends, oldest first, from the one holding `first` to the one ending at `now`. */
function periods(window: ProgressWindow, first: number, now: Date) {
  const end = now.getTime();

  if (window === "all") {
    // Calendar months in UTC, the server's calendar; the last ends now.
    const from = new Date(first);
    const months =
      (now.getUTCFullYear() - from.getUTCFullYear()) * 12 +
      now.getUTCMonth() -
      from.getUTCMonth() +
      1;

    return Array.from({ length: months }, (_, i) => {
      const month = from.getUTCMonth() + i;

      return {
        start: Date.UTC(from.getUTCFullYear(), month, 1),
        end:
          i === months - 1
            ? end
            : Date.UTC(from.getUTCFullYear(), month + 1, 1),
      };
    });
  }

  const { points, ms } = ROLLING[window];

  return Array.from({ length: points }, (_, i) => ({
    start: end - (points - i) * ms,
    end: end - (points - 1 - i) * ms,
  })).filter((p) => p.end > first);
}

/** A stretch of time: after `start`, up to `end`. */
type Span = { start: number; end: number };

/** Share right, speed and share too slow of the `rows` in each of `spans`, from one pass over them; Typing race's never count. */
function figuresIn(
  rows: Iterable<TimedAnswerRow>,
  spans: readonly Span[],
): ProgressFigures[] {
  const tallies = spans.map(({ start, end }) => ({
    start,
    end,
    total: 0,
    right: 0,
    tooSlow: 0,
    timed: 0,
    ms: 0,
  }));

  for (const { at, promptKind, outcome, answerMs } of rows) {
    const time = at.getTime();

    for (const t of promptKind === "typing" ? [] : tallies) {
      if (time > t.start && time <= t.end) {
        t.total += 1;
        t.tooSlow += outcome === "timeout" ? 1 : 0;

        if (outcome === "correct") {
          t.right += 1;
          t.timed += answerMs === null ? 0 : 1;
          t.ms += answerMs ?? 0;
        }
      }
    }
  }

  return tallies.map(({ total, right, tooSlow, timed, ms }) => ({
    right: total > 0 ? right / total : null,
    speedMs: timed > 0 ? ms / timed : null,
    tooSlow: total > 0 ? tooSlow / total : null,
  }));
}

/** A rolling window and the one before it, up to `end`. */
function windowSpans(
  { points, ms }: { points: number; ms: number },
  end: number,
): [window: Span, before: Span] {
  const start = end - points * ms;

  return [
    { start, end },
    { start: start - points * ms, end: start },
  ];
}

/**
 * This week's figures as of `now` (#605's table): the change in SOLID items
 * over the last 7 days, and the share right in them and in the 7 before.
 * Each share is null with no answers; Typing race answers never count.
 */
export function weekChange(
  rows: Iterable<TimedAnswerRow>,
  solidAt: SolidAt,
  now: Date,
) {
  const spans = windowSpans({ points: 7, ms: DAY_MS }, now.getTime());
  const [window, before] = figuresIn(rows, spans);
  const [solid, solidBefore] = solidAt([now, new Date(spans[0].start)]);

  return {
    solidChange: solid - solidBefore,
    right: window.right,
    before: before.right,
  };
}

/** RIGHT's change this week (`weekChange`), in whole points as each week's share reads; null without both weeks' answers, or no week yet. */
export function rightChange(week: ReturnType<typeof weekChange> | null) {
  return week?.right == null || week.before === null
    ? null
    : Math.round(100 * week.right) - Math.round(100 * week.before);
}

/**
 * The charts for `window` as of `now`, from an account's rounds in one pack
 * (gone through more than once) and `solidAt`, which counts the SOLID items
 * of the same rounds: before its first round, the first week with nothing
 * drawn. Typing race
 * answers never count.
 */
export function progressSeries(
  rows: Iterable<TimedAnswerRow>,
  solidAt: SolidAt,
  window: ProgressWindow,
  now: Date,
): ProgressSeries {
  const end = now.getTime();
  let first = Infinity;

  for (const { promptKind, at } of rows) {
    if (promptKind !== "typing" && at.getTime() <= end) {
      first = Math.min(first, at.getTime());
    }
  }

  if (first === Infinity) {
    return {
      since: null,
      firstWeek: true,
      points: [],
      solid: 0,
      solidChange: null,
      window: { right: null, speedMs: null, tooSlow: null },
      before: null,
    };
  }

  const spans = periods(window, first, now);
  // ALL TIME has nothing before it to compare with.
  const [whole, before] =
    window === "all"
      ? [{ start: -Infinity, end }]
      : windowSpans(ROLLING[window], end);
  const [wholeFigures, beforeFigures, ...figures] = figuresIn(rows, [
    whole,
    before ?? whole,
    ...spans,
  ]);
  const [solid, solidBefore, ...solids] = solidAt(
    [end, before?.end ?? end, ...spans.map((span) => span.end)].map(
      (at) => new Date(at),
    ),
  );

  return {
    since: new Date(first),
    firstWeek: end - first < FIRST_WEEK_MS,
    points: spans.map((span, i) => ({
      end: new Date(span.end),
      solid: solids[i],
      ...figures[i],
    })),
    solid,
    solidChange: before ? solid - solidBefore : null,
    window: wholeFigures,
    before: before ? beforeFigures : null,
  };
}
