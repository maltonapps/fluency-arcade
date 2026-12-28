import { createHash } from "node:crypto";

import { COACH, DIRECTIONS } from "@fluency-arcade/core/config/game";
import { arcadeMinigamesDealt } from "@fluency-arcade/core/features/arcade/arcadeGames";
import { utcDay } from "@fluency-arcade/core/features/daily/daily";
import type { MinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import { loadPack, loadWordNotes } from "@fluency-arcade/core/packs/index";
import {
  and,
  count,
  desc,
  eq,
  gt,
  gte,
  inArray,
  isNotNull,
  max,
  ne,
  sql,
} from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import {
  BEST_TIP_GAMES,
  type CoachTip,
  type HubStats,
  hubTip,
} from "@/features/coach/coachTip";
import {
  gotDown,
  slowWord,
  triedGames,
  weakerDirection,
} from "@/features/hub/hubRules";

import { BESTS_TAG } from "../../../../server/data/bests";
import { getDb } from "../../../../server/db";
import {
  bestScore,
  dailyStreak,
  duel,
  itemStat,
  roundResult,
} from "../../../../server/schema";
import { DAILY_TAG } from "../../../daily/server/data/daily";
import { WORDBOOK_TAG } from "../../../wordbook/server/wordbookPage";

import "server-only";

/** The time this many days back. */
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

/** The minigames whose rounds count toward the weaker direction and slow word: those that ask a word either way, the player answering at once. */
const DIRECTION_MINIGAMES = [
  "word-strike",
  "multiple-choice",
] as const satisfies readonly MinigameId[];

/** Who played, in which pack: every query's filter on the round log. */
const roundsOf = (userId: string, packId: string) =>
  and(eq(roundResult.userId, userId), eq(roundResult.packId, packId));

/**
 * Got it down's candidates: each word's item stats (gap sentences left out)
 * with a run of right answers long enough, seen this week, and when the
 * run's third right answer was: the round `streak - 3` back from the latest,
 * as the run's rounds are the latest ones.
 */
function streakRows(userId: string, packId: string) {
  const third = sql`(select ${roundResult.at} from ${roundResult}
    where ${roundResult.userId} = ${itemStat.userId}
      and ${roundResult.packId} = ${itemStat.packId}
      and ${roundResult.itemId} = ${itemStat.itemId}
      and ${roundResult.promptKind} = ${itemStat.promptKind}
    order by ${roundResult.at} desc
    offset ${itemStat.streak} - ${COACH.gotDownStreak} limit 1)`;

  return getDb()
    .select({
      itemId: itemStat.itemId,
      streak: itemStat.streak,
      misses: sql`${itemStat.wrong} + ${itemStat.timeouts}`.mapWith(Number),
      thirdRightAt: third.mapWith(roundResult.at),
    })
    .from(itemStat)
    .where(
      and(
        eq(itemStat.userId, userId),
        eq(itemStat.packId, packId),
        ne(itemStat.promptKind, "gap"),
        gte(itemStat.streak, COACH.gotDownStreak),
        gt(itemStat.lastSeenAt, daysAgo(COACH.weekDays)),
      ),
    );
}

/** Word Strike and Multiple choice rounds over the last `COACH.directionDays` days, by direction. */
async function directionTally(userId: string, packId: string) {
  const rows = await getDb()
    .select({
      kind: roundResult.promptKind,
      rounds: count(),
      right:
        sql`count(*) filter (where ${roundResult.outcome} = 'correct')`.mapWith(
          Number,
        ),
    })
    .from(roundResult)
    .innerJoin(duel, eq(roundResult.duelId, duel.id))
    .where(
      and(
        roundsOf(userId, packId),
        inArray(roundResult.promptKind, DIRECTIONS),
        inArray(duel.minigameId, DIRECTION_MINIGAMES),
        gt(roundResult.at, daysAgo(COACH.directionDays)),
      ),
    )
    .groupBy(roundResult.promptKind);
  const of = (kind: string) => {
    const row = rows.find((r) => r.kind === kind);

    return { rounds: row?.rounds ?? 0, right: row?.right ?? 0 };
  };

  return { toTarget: of("toTarget"), toBase: of("toBase") };
}

/**
 * Each word's right answers over the last `COACH.slowDays` days, in Word
 * Strike and Multiple choice (Listening's time includes hearing the word).
 */
function speedRows(userId: string, packId: string) {
  return getDb()
    .select({
      itemId: roundResult.itemId,
      rights: count(),
      medianMs:
        sql`percentile_cont(0.5) within group (order by ${roundResult.answerMs})`.mapWith(
          Number,
        ),
      lastAt: sql`max(${roundResult.at})`.mapWith(roundResult.at),
    })
    .from(roundResult)
    .innerJoin(duel, eq(roundResult.duelId, duel.id))
    .where(
      and(
        roundsOf(userId, packId),
        eq(roundResult.outcome, "correct"),
        inArray(roundResult.promptKind, DIRECTIONS),
        inArray(duel.minigameId, DIRECTION_MINIGAMES),
        isNotNull(roundResult.answerMs),
        gt(roundResult.at, daysAgo(COACH.slowDays)),
      ),
    )
    .groupBy(roundResult.itemId);
}

/** The ARCADE minigames this pack can deal, in the page's order. */
const dealable = async (packId: string) =>
  arcadeMinigamesDealt(await loadPack(packId));

/** The best row read as the tip's game, which the query already limited to `BEST_TIP_GAMES`. */
function bestTipOf(
  row: { minigameId: string; score: number } | undefined,
): HubStats["best"] {
  const game = BEST_TIP_GAMES.find((g) => g === row?.minigameId);

  return row && game ? { minigameId: game, score: row.score } : null;
}

/** The signed-in account's stats in one pack that the hub coach reads. */
async function hubStats(userId: string, packId: string): Promise<HubStats> {
  const db = getDb();
  const [duels, bests, missed, streak, best, streaks, tally, speeds, games] =
    await Promise.all([
      db
        .selectDistinct({ minigameId: duel.minigameId })
        .from(duel)
        .where(and(eq(duel.userId, userId), eq(duel.packId, packId))),
      db
        .selectDistinct({ minigameId: bestScore.minigameId })
        .from(bestScore)
        .where(and(eq(bestScore.userId, userId), eq(bestScore.packId, packId))),
      // The item missed most this week; a tie goes to the latest miss.
      db
        .select({ itemId: roundResult.itemId, count: count() })
        .from(roundResult)
        .where(
          and(
            roundsOf(userId, packId),
            ne(roundResult.outcome, "correct"),
            gt(roundResult.at, daysAgo(COACH.weekDays)),
          ),
        )
        .groupBy(roundResult.itemId)
        .orderBy(desc(count()), desc(max(roundResult.at)))
        .limit(1),
      db
        .select({ lastDay: dailyStreak.lastDay, current: dailyStreak.current })
        .from(dailyStreak)
        .where(
          and(eq(dailyStreak.userId, userId), eq(dailyStreak.packId, packId)),
        ),
      // Only a game on the ARCADE page that keeps points (#917).
      db
        .select({ minigameId: bestScore.minigameId, score: bestScore.score })
        .from(bestScore)
        .where(
          and(
            eq(bestScore.userId, userId),
            eq(bestScore.packId, packId),
            inArray(bestScore.minigameId, BEST_TIP_GAMES),
          ),
        )
        .orderBy(desc(bestScore.score))
        .limit(1),
      streakRows(userId, packId),
      directionTally(userId, packId),
      speedRows(userId, packId),
      dealable(packId),
    ]);

  const { played, untried } = triedGames(games, duels, bests);

  return {
    played,
    missedThisWeek: missed.at(0) ?? null,
    streak: streak.at(0) ?? null,
    best: bestTipOf(best.at(0)),
    gotDown: gotDown(streaks, new Date()),
    untried,
    weakerDirection: weakerDirection(tally),
    slow: slowWord(speeds),
  };
}

/** The account's place in the daily rotation of tips: a number from its id, so players' tips differ on the same day. */
const rotationSeed = (userId: string) =>
  createHash("sha256").update(userId).digest().readUInt32BE(0);

/**
 * Stik's tip on the hub: the guest tip for a guest (ADR 0008), or the one
 * picked from the account's stats in this pack, with the word note of a
 * word it names. Private, and updated with
 * any of the tags of the stats it reads (a duel, a daily run or a best).
 * Its client stale time (5 minutes) is the coach bubble's cache window: a hub
 * restored from the browser's cache within it shows the tip at once, a hub
 * loaded after it plays the arrival again.
 */
export async function loadHubTip(
  userId: string | null,
  packId: string,
): Promise<CoachTip> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG, DAILY_TAG, BESTS_TAG);

  const today = utcDay(new Date());

  if (!userId) {
    return hubTip(null, today, new Map(), 0);
  }

  const [stats, notes] = await Promise.all([
    hubStats(userId, packId),
    loadWordNotes(packId),
  ]);

  return hubTip(stats, today, notes, rotationSeed(userId));
}
