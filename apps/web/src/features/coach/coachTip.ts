/**
 * Stik the stats coach: which tip the coach gives, picked from stats the
 * account already keeps. Pure, so the server and the tests share it.
 */

import {
  ARCADE_GAMES,
  type ArcadeGame,
} from "@fluency-arcade/core/features/arcade/arcadeGames";
import { dayBefore } from "@fluency-arcade/core/features/daily/daily";
import {
  anyLessonDone,
  type LessonsDone,
} from "@fluency-arcade/core/features/lessons/lessonsDone";
import type { MinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { Direction } from "@fluency-arcade/core/game/types";

const DAY_MS = 86_400_000;

/** An ARCADE game whose best is points; Avalanche run's is WPM. */
type BestTipGame = Exclude<ArcadeGame, "typing-race">;

/**
 * The games the best tip can name (#917): those on the ARCADE page that keep
 * points, so PLAY opens one the player finds there. Practice games, story
 * and flashcards keep bests too, but are never named.
 */
export const BEST_TIP_GAMES = ARCADE_GAMES.filter(
  (game): game is BestTipGame => game !== "typing-race",
);

/** A word Stik names, with the word note it adds as a second sentence (null if the word has none). */
type NamedWord = { itemId: string; note: string | null };

/** An account's stats in one language pack, as the hub coach reads them. */
export type HubStats = {
  /** Whether the account has a duel or a best score in this pack. */
  played: boolean;
  missedThisWeek: { itemId: string; count: number } | null;
  streak: { lastDay: string; current: number } | null;
  /** The highest best in this pack of the `BEST_TIP_GAMES`. */
  best: { minigameId: BestTipGame; score: number } | null;
  /** The word got down most recently this week, and how many were. */
  gotDown: { itemId: string; count: number } | null;
  /** A minigame the pack can deal that the account has never played in it. */
  untried: MinigameId | null;
  weakerDirection: Direction | null;
  slow: { itemId: string; medianMs: number } | null;
};

/** One coach tip: what Stik says, with the numbers it says. */
export type CoachTip =
  | { kind: "guest" }
  | { kind: "firstWords" }
  | { kind: "welcome" }
  | ({ kind: "missed"; count: number } & NamedWord)
  | { kind: "streak"; days: number }
  | ({ kind: "gotDown"; count: number } & NamedWord)
  | { kind: "untried"; minigameId: MinigameId }
  | { kind: "direction"; weaker: Direction }
  | ({ kind: "slow"; seconds: number } & NamedWord)
  | { kind: "best"; minigameId: BestTipGame; score: number }
  | { kind: "nudge" };

/**
 * The tips that take turns, each null when it doesn't apply, in the fixed
 * order the daily rotation steps through.
 */
function rotation(
  stats: HubStats,
  notes: ReadonlyMap<string, string>,
): (CoachTip | null)[] {
  const named = (itemId: string) => ({
    itemId,
    note: notes.get(itemId) ?? null,
  });
  const { missedThisWeek: missed, gotDown, untried, slow, best } = stats;

  return [
    missed && { kind: "missed", count: missed.count, ...named(missed.itemId) },
    gotDown && {
      kind: "gotDown",
      count: gotDown.count,
      ...named(gotDown.itemId),
    },
    untried === null ? null : { kind: "untried", minigameId: untried },
    stats.weakerDirection && {
      kind: "direction",
      weaker: stats.weakerDirection,
    },
    slow && {
      kind: "slow",
      seconds: Math.round(slow.medianMs / 1000),
      ...named(slow.itemId),
    },
    best && { kind: "best", ...best },
  ];
}

/**
 * The hub's one tip. Null stats is a guest, who keeps none (ADR 0008).
 * `notes` is the pack's word notes by item id. Streak at risk comes first,
 * since it can't wait; otherwise the tips that apply take turns, one a UTC
 * day: (day + `seed`) round-robin, so the tip holds all day and the next day
 * brings another. `seed` is a number from the account id, so two players
 * don't get the same tip on the same day.
 */
export function hubTip(
  stats: HubStats | null,
  today: string,
  notes: ReadonlyMap<string, string>,
  seed: number,
): CoachTip {
  if (!stats) {
    return { kind: "guest" };
  }

  if (!stats.played) {
    return { kind: "welcome" };
  }

  // Done yesterday, not yet today: the streak ends at midnight UTC.
  if (stats.streak && stats.streak.lastDay === dayBefore(today)) {
    return { kind: "streak", days: stats.streak.current };
  }

  const applying = rotation(stats, notes).filter((t) => t !== null);

  if (applying.length === 0) {
    return { kind: "nudge" };
  }

  const day = Date.parse(today) / DAY_MS;

  return applying[(day + seed) % applying.length] ?? { kind: "nudge" };
}

/**
 * What Stik tells a guest (#1343), from the lessons this browser has done in
 * the chosen course: none sends them to lessons, to learn their first five
 * words; after their first lesson, sign in. Null until the browser's lessons
 * are known, when Stik waits.
 */
export const guestTip = (lessons: {
  known: boolean;
  done: LessonsDone;
}): CoachTip | null =>
  lessons.known
    ? { kind: anyLessonDone(lessons.done) ? "guest" : "firstWords" }
    : null;

/** One key per tip and its numbers, so a new tip or number plays the arrival again. */
export const tipKey = (tip: object) => `coach:${JSON.stringify(tip)}`;
