/**
 * The Wordbook and the Progress page worked out as they were before #1563: a
 * row for every answer, all kept, and each figure from its own pass over
 * them. Slow and plain: `wordHistory.test.mts` holds today's reads to it.
 */
import { WORDBOOK } from "@fluency-arcade/core/config/game";
import {
  type BreakdownRow,
  breakdownRows,
  breakdownSkills,
  breakdownTopics,
} from "@fluency-arcade/core/features/progress-page/breakdown";
import { packCoverage } from "@fluency-arcade/core/features/progress-page/packCoverage";
import type { Progress } from "@fluency-arcade/core/features/progress-page/progressJson";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { dueForecast } from "@fluency-arcade/core/features/wordbook/dueForecast";
import { dueItems } from "@fluency-arcade/core/features/wordbook/dueToday";
import {
  byLabel,
  itemLabel,
} from "@fluency-arcade/core/features/wordbook/itemLabel";
import { mixedUpPairs } from "@fluency-arcade/core/features/wordbook/mixedUp";
import { slowWords } from "@fluency-arcade/core/features/wordbook/slowWords";
import { weakWay } from "@fluency-arcade/core/features/wordbook/weakWay";
import type { AppWordbook } from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  groupByLabel,
  type LabelledItem,
} from "@fluency-arcade/core/features/wordbook/wordbookLabels";
import { cardOf } from "@fluency-arcade/core/game/fsrs/cardOf";
import {
  cardAnswerOf,
  type TimedAnswerRow,
} from "@fluency-arcade/core/game/fsrs/dueCards";
import { offeredGrammar } from "@fluency-arcade/core/game/minigames/shared/grammarGaps";
import {
  askableGaps,
  loadPack,
  packItems,
} from "@fluency-arcade/core/packs/index";
import { getDb } from "@fluency-arcade/server/db";
import { readAnswerRows } from "@fluency-arcade/server/features/study/data/due";
import { readRecentRows } from "@fluency-arcade/server/features/wordbook/data/recentRows";
import {
  loadItemIds,
  readMissedCount,
} from "@fluency-arcade/server/features/wordbook/data/wordbookItems";
import { loadEntries } from "@fluency-arcade/server/features/wordbook/data/wordbookTotals";
import { duel, roundResult } from "@fluency-arcade/server/schema";
import { and, eq, ne } from "drizzle-orm";

const DAY_MS = 86_400_000;
const WEEK_MS = WORDBOOK.weekDays * DAY_MS;

/** The account's answers in the pack to items it knows. */
async function rowsOf(userId: string, packId: string) {
  const known = await loadItemIds(packId);

  return (await readAnswerRows(userId, packId)).filter((r) =>
    known.has(r.itemId),
  );
}

/** Every item answered up to `at`, labelled then. */
function labelled(all: readonly TimedAnswerRow[], at: Date): LabelledItem[] {
  const rows = all.filter((r) => r.at <= at);

  return [...Map.groupBy(rows, (r) => r.itemId)].map(([itemId, answers]) => {
    const cards = [...Map.groupBy(answers, (a) => a.promptKind).values()].map(
      (kind) => cardOf(kind.map(cardAnswerOf), at),
    );

    return {
      itemId,
      label: itemLabel(cards, answers.length),
      lastAt: new Date(Math.max(...answers.map((a) => a.at.getTime()))),
      nextDue: new Date(Math.min(...cards.map((c) => c.due.getTime()))),
      studied: answers.some((a) => a.rating !== null),
    };
  });
}

const solidAt = (rows: readonly TimedAnswerRow[], at: number) =>
  labelled(rows, new Date(at)).filter((i) => i.label.label === "solid").length;

const between = (rows: readonly TimedAnswerRow[], start: number, end: number) =>
  rows.filter((r) => r.at.getTime() > start && r.at.getTime() <= end);

const isRight = (r: TimedAnswerRow) => r.outcome === "correct";

const mean = (values: readonly number[]) =>
  values.length > 0
    ? values.reduce((sum, v) => sum + v, 0) / values.length
    : null;

const timesOf = (rows: readonly TimedAnswerRow[]) =>
  rows.flatMap((r) => (isRight(r) && r.answerMs !== null ? [r.answerMs] : []));

const share = (
  rows: readonly TimedAnswerRow[],
  counts: (r: TimedAnswerRow) => boolean,
) => (rows.length > 0 ? rows.filter(counts).length / rows.length : null);

const figures = (rows: readonly TimedAnswerRow[]) => ({
  right: share(rows, isRight),
  speedMs: mean(timesOf(rows)),
  tooSlow: share(rows, (r) => r.outcome === "timeout"),
});

function weeksOf(rows: readonly TimedAnswerRow[], now: number) {
  const first = Math.min(...rows.map((r) => r.at.getTime()));
  const weeks =
    rows.length === 0
      ? 0
      : Math.min(WORDBOOK.chartWeeks, Math.floor((now - first) / WEEK_MS) + 1);

  return Array.from({ length: weeks }, (_, i) => {
    const end = now - (weeks - 1 - i) * WEEK_MS;

    return {
      solid: solidAt(rows, end),
      right: share(between(rows, end - WEEK_MS, end), isRight),
    };
  });
}

function troubleOf(rows: readonly TimedAnswerRow[]) {
  return [...Map.groupBy(rows, (r) => r.itemId)]
    .map(([itemId, answers]) => {
      const inOrder = answers.toSorted(
        (a, b) => a.at.getTime() - b.at.getTime(),
      );
      const right = inOrder.filter(isRight).length;

      return {
        word: {
          itemId,
          right,
          total: inOrder.length,
          missedLast: inOrder.length - 1 - inOrder.findLastIndex(isRight),
        },
        share: right / inOrder.length,
        lastMiss:
          inOrder.findLast((a) => !isRight(a))?.at.getTime() ?? -Infinity,
      };
    })
    .filter(
      (t) =>
        t.word.total >= WORDBOOK.troubleAnswers &&
        t.share <= WORDBOOK.troubleRight,
    )
    .sort(
      (a, b) =>
        a.share - b.share ||
        b.lastMiss - a.lastMiss ||
        a.word.itemId.localeCompare(b.word.itemId),
    )
    .slice(0, WORDBOOK.troubleWords)
    .map((t) => t.word);
}

function weakTopicOf(
  topics: ReturnType<typeof breakdownTopics>,
  rows: readonly TimedAnswerRow[],
  items: readonly LabelledItem[],
) {
  const solid = new Set(
    items.filter((i) => i.label.label === "solid").map((i) => i.itemId),
  );
  const answered = [...topics].flatMap(([topic, words]) => {
    const answers = rows.filter((r) => words.has(r.itemId));

    return answers.length > 0 ? [{ topic, words, answers }] : [];
  });
  const ids = new Set(answered.flatMap((t) => t.answers.map((r) => r.itemId)));

  if (answered.some((t) => [...ids].every((id) => t.words.has(id)))) {
    return null;
  }

  const weakest = answered
    .map(({ topic, words, answers }) => ({
      topic,
      solid: [...words].filter((id) => solid.has(id)).length,
      total: words.size,
      right: share(answers, isRight) ?? 0,
    }))
    .filter((t) => t.solid < t.total)
    .sort((a, b) => a.solid / a.total - b.solid / b.total || a.right - b.right)
    .at(0);

  return weakest
    ? { topic: weakest.topic, solid: weakest.solid, total: weakest.total }
    : null;
}

export async function wordbookBefore(
  userId: string,
  packId: string,
): Promise<AppWordbook> {
  const now = new Date();
  const pack = await loadPack(packId);
  const known = await loadItemIds(packId);
  const rows = await rowsOf(userId, packId);
  const recent = await readRecentRows(userId, packId, now);
  const items = labelled(rows, now);
  const stats = new Map(
    (await loadEntries(userId, packId, known)).map((e) => [e.itemId, e]),
  );
  const entries = items.flatMap((item) => {
    const entry = stats.get(item.itemId);

    return entry ? [{ ...entry, ...item }] : [];
  });
  const groups = groupByLabel(entries);
  const slow = slowWords(pack, recent, now);
  const slowest = slow.at(0);
  const lately = between(
    rows,
    now.getTime() - WORDBOOK.answerTimeDays * DAY_MS,
    now.getTime(),
  );

  return {
    book: {
      counts: byLabel((label) => groups[label].length),
      tomorrow: dueForecast(entries, now).tomorrow,
      groups,
      whole: true,
      at: now,
    },
    boards: {
      weeks: weeksOf(rows, now.getTime()),
      today:
        items.length === 0
          ? null
          : {
              due: dueItems(items, rows),
              answerMs: mean(timesOf(lately)) ?? WORDBOOK.answerTimeMs,
              trouble: troubleOf(rows),
              weakTopic: weakTopicOf(breakdownTopics(pack), rows, items),
              weakWay: weakWay(
                recent.filter((r) => known.has(r.itemId)),
                now,
                { gaps: askableGaps(pack).length > 0 },
              ),
              mixedUp: mixedUpPairs(pack, recent, now).at(0) ?? null,
              slow: slowest ? { count: slow.length, slowest } : null,
            },
    },
    missed: await readMissedCount(userId, packId),
  };
}

/** The charts' points, oldest first: 28 days, 13 weeks, or every calendar month in UTC since `first`. */
function spansOf(window: ProgressWindow, first: number, now: Date) {
  const end = now.getTime();

  if (window === "all") {
    const from = new Date(first);
    const spans: { start: number; end: number }[] = [];

    for (let i = 0; spans.at(-1)?.end !== end; i += 1) {
      const month = (n: number) =>
        Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + n, 1);

      spans.push({ start: month(i), end: Math.min(month(i + 1), end) });
    }

    return spans;
  }

  const [points, ms] = window === "4w" ? [28, DAY_MS] : [13, 7 * DAY_MS];

  return Array.from({ length: points }, (_, i) => ({
    start: end - (points - i) * ms,
    end: end - (points - 1 - i) * ms,
  })).filter((span) => span.end > first);
}

export async function progressBefore(
  userId: string,
  packId: string,
  window: ProgressWindow,
): Promise<Progress> {
  const now = new Date();
  const end = now.getTime();
  const rows = await rowsOf(userId, packId);
  const coverage = packCoverage(
    packItems(await loadPack(packId)),
    new Map(labelled(rows, now).map((i) => [i.itemId, i.label.label])),
  );

  if (rows.length === 0) {
    return {
      series: {
        since: null,
        firstWeek: true,
        points: [],
        solid: 0,
        solidChange: null,
        window: figures([]),
        before: null,
      },
      coverage,
    };
  }

  const first = Math.min(...rows.map((r) => r.at.getTime()));
  const length = (window === "4w" ? 28 : 91) * DAY_MS;
  const solid = solidAt(rows, end);

  return {
    series: {
      since: new Date(first),
      firstWeek: end - first < 7 * DAY_MS,
      points: spansOf(window, first, now).map((span) => ({
        end: new Date(span.end),
        solid: solidAt(rows, span.end),
        ...figures(between(rows, span.start, span.end)),
      })),
      solid,
      ...(window === "all"
        ? { solidChange: null, window: figures(rows), before: null }
        : {
            solidChange: solid - solidAt(rows, end - length),
            window: figures(between(rows, end - length, end)),
            before: figures(between(rows, end - 2 * length, end - length)),
          }),
    },
    coverage,
  };
}

/** The breakdown from a row for every answer: its own sums are the same code, so this holds only the read to what it was. */
export async function breakdownBefore(
  userId: string,
  packId: string,
  window: ProgressWindow,
  by: BreakdownRow["by"],
): Promise<BreakdownRow[]> {
  const pack = await loadPack(packId);
  const tiers = new Map(packItems(pack).map((i) => [i.id, i.tier]));
  const rows = await getDb()
    .select({
      itemId: roundResult.itemId,
      promptKind: roundResult.promptKind,
      outcome: roundResult.outcome,
      answerMs: roundResult.answerMs,
      at: roundResult.at,
      rating: roundResult.rating,
      answerBy: duel.answerBy,
      game: duel.minigameId,
    })
    .from(roundResult)
    .innerJoin(duel, eq(duel.id, roundResult.duelId))
    .where(
      and(
        eq(roundResult.userId, userId),
        eq(roundResult.packId, packId),
        ne(roundResult.promptKind, "typing"),
      ),
    );

  return breakdownRows(
    by,
    rows.filter((r) => tiers.has(r.itemId)),
    {
      tierOf: (id) => tiers.get(id),
      topics: breakdownTopics(pack),
      grammar: offeredGrammar(pack).map((g) => g.id),
      skills: breakdownSkills(pack),
    },
    window,
    new Date(),
  );
}
