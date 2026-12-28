/**
 * WEAK SPOTS' TRIPS YOU UP (#592): the one way of answering the player is
 * weakest at, worked out from the last days of the round log on read;
 * nothing is stored.
 */
import { FLASHCARDS_ID, WORDBOOK } from "../../config/game.ts";
import type { AnswerRow } from "../../game/fsrs/dueCards.ts";
import type { AnswerBy } from "../../game/types.ts";

/** The ways compared, in the order a tie goes to. */
export const WEAK_WAYS = [
  "toTarget",
  "toBase",
  "gap",
  "listening",
  "typing",
] as const;
export type WeakWayKind = (typeof WEAK_WAYS)[number];

/** The ways a round counts under by its game and prompt kind; typing is compared apart. */
type AnswerWay = Exclude<WeakWayKind, "typing">;
const ANSWER_WAYS = WEAK_WAYS.filter((w): w is AnswerWay => w !== "typing");

/**
 * The weak way and its two shares right, in whole percent: its own, and the
 * other ways' together (for typing, the same items' picked share).
 */
export type WeakWay = { way: WeakWayKind; right: number; rest: number };

/** A round with its duel's game and how it was answered (#1210). */
export type WayRow = Pick<
  AnswerRow,
  "itemId" | "promptKind" | "outcome" | "at"
> & {
  minigameId: string;
  answerBy: AnswerBy | null;
};

type Share = { right: number; total: number };

const shareOf = (rows: readonly WayRow[]): Share => ({
  right: rows.filter((r) => r.outcome === "correct").length,
  total: rows.length,
});

const sum = (shares: readonly Share[]): Share => ({
  right: shares.reduce((n, s) => n + s.right, 0),
  total: shares.reduce((n, s) => n + s.total, 0),
});

const ratio = (s: Share) => s.right / s.total;

const percent = (s: Share) => Math.round(ratio(s) * 100);

type Candidate = { way: WeakWayKind; gap: number; own: Share; rest: Share };

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Which of the first four ways a round counts under; null for one in none:
 * matching pairs, Typing race and flashcards, which the player rates.
 */
function answerWay(row: WayRow): AnswerWay | null {
  if (row.minigameId === FLASHCARDS_ID) {
    return null;
  }

  if (row.minigameId === "listening") {
    return "listening";
  }

  switch (row.promptKind) {
    case "toTarget":
    case "toBase":
    case "gap":
      return row.promptKind;
    default:
      return null;
  }
}

/**
 * The four answer ways' weak gaps: each needs enough answers, and so do the
 * other three together. Gap sentences aren't one in a pack without Gap
 * Guard's, where its PLAY would have nothing to open.
 */
function answerCandidates(rows: readonly WayRow[], gaps: boolean): Candidate[] {
  // Loops rather than Map.groupBy, which the mobile app's Hermes lacks.
  const shares = new Map<AnswerWay, Share>(
    ANSWER_WAYS.map((way) => [way, { right: 0, total: 0 }]),
  );

  for (const row of rows) {
    const way = answerWay(row);
    const share = way && shares.get(way);

    if (share) {
      share.total += 1;
      share.right += row.outcome === "correct" ? 1 : 0;
    }
  }

  return ANSWER_WAYS.flatMap((way): Candidate[] => {
    if (way === "gap" && !gaps) {
      return [];
    }

    const own = shares.get(way) ?? shareOf([]);
    const rest = sum(
      ANSWER_WAYS.filter((w) => w !== way).map(
        (w) => shares.get(w) ?? shareOf([]),
      ),
    );

    if (
      own.total < WORDBOOK.weakWayAnswers ||
      rest.total < WORDBOOK.weakWayAnswers
    ) {
      return [];
    }

    const gap = ratio(rest) - ratio(own);

    return weakEnough(gap, WORDBOOK.weakWayGap)
      ? [{ way, gap, own, rest }]
      : [];
  });
}

/** How a round was answered, for typing's comparison: Multiple choice is always picked, from before #1210 too; null where it isn't known or isn't typed or picked. */
const answeredBy = (row: WayRow): "type" | "pick" | null =>
  row.minigameId === "multiple-choice"
    ? "pick"
    : row.answerBy === "type" || row.answerBy === "pick"
      ? row.answerBy
      : null;

/**
 * Typing's gap, compared with picking on the same items only, as picking
 * from four is easier: the items answered both ways, enough of them.
 */
function typingCandidate(rows: readonly WayRow[]): Candidate[] {
  const typed = rows.filter((r) => answeredBy(r) === "type");
  const picked = rows.filter((r) => answeredBy(r) === "pick");
  const pickedItems = new Set(picked.map((r) => r.itemId));
  const both = new Set(
    typed.map((r) => r.itemId).filter((id) => pickedItems.has(id)),
  );

  if (both.size < WORDBOOK.weakTypingItems) {
    return [];
  }

  const own = shareOf(typed.filter((r) => both.has(r.itemId)));
  const rest = shareOf(picked.filter((r) => both.has(r.itemId)));
  const gap = ratio(rest) - ratio(own);

  return weakEnough(gap, WORDBOOK.weakTypingGap)
    ? [{ way: "typing", gap, own, rest }]
    : [];
}

/** Room for floating point when gaps are compared: 70% - 60% is a hair under 0.1. */
const TOLERANCE = 1e-9;

/** Whether a gap reaches its limit. */
const weakEnough = (gap: number, limit: number) => gap > limit - TOLERANCE;

/** Bigger gaps first; gaps equal but for floating point tie. */
const byGap = (a: Candidate, b: Candidate) =>
  Math.abs(b.gap - a.gap) < TOLERANCE ? 0 : b.gap - a.gap;

/** What the weak ways read of the pack. */
type WayPack = {
  /** Whether the pack has Gap Guard's sentences, which study mode's GAP GUARD asks. */
  gaps: boolean;
};

/**
 * Every way whose gap is weak enough to show, the biggest first, ties in
 * `WEAK_WAYS`' order. Reads the rounds of the last `WORDBOOK.weakWayDays`
 * days.
 */
export function weakWays(
  rows: readonly WayRow[],
  now: Date,
  pack: WayPack,
): WeakWay[] {
  const since = now.getTime() - WORDBOOK.weakWayDays * DAY_MS;
  const recent = rows.filter((r) => r.at.getTime() > since);

  return (
    [...answerCandidates(recent, pack.gaps), ...typingCandidate(recent)]
      // A stable sort keeps the ways' order on a tie.
      .sort(byGap)
      .map(({ way, own, rest }) => ({
        way,
        right: percent(own),
        rest: percent(rest),
      }))
  );
}

/** The weakest way (`weakWays`); null when none is weak enough to show. */
export const weakWay = (
  rows: readonly WayRow[],
  now: Date,
  pack: WayPack,
): WeakWay | null => weakWays(rows, now, pack).at(0) ?? null;
