import { WORDBOOK } from "@fluency-arcade/core/config/game";
import type { MixRow } from "@fluency-arcade/core/features/wordbook/mixedUp";
import type { SlowRow } from "@fluency-arcade/core/features/wordbook/slowWords";
import type { WayRow } from "@fluency-arcade/core/features/wordbook/weakWay";
import { and, eq, gt } from "drizzle-orm";

import { getDb } from "../../../../server/db";
import { duel, roundResult } from "../../../../server/schema";

import "server-only";

/** A round as TRIPS YOU UP, MIXED UP and RIGHT BUT SLOW read it. */
export type RecentRow = WayRow & MixRow & SlowRow;

/**
 * An account's rounds in one pack over TRIPS YOU UP's last days (#592),
 * each with its duel's game and how it was answered (#1210), and the
 * answer given and its time, which MIXED UP and RIGHT BUT SLOW read
 * (#1212): WEAK SPOTS and their two decks.
 */
export function readRecentRows(
  userId: string,
  packId: string,
  now: Date,
): Promise<RecentRow[]> {
  const since = new Date(now.getTime() - WORDBOOK.weakWayDays * 86_400_000);

  return getDb()
    .select({
      itemId: roundResult.itemId,
      promptKind: roundResult.promptKind,
      outcome: roundResult.outcome,
      given: roundResult.given,
      answerMs: roundResult.answerMs,
      at: roundResult.at,
      minigameId: duel.minigameId,
      answerBy: duel.answerBy,
    })
    .from(roundResult)
    .innerJoin(duel, eq(roundResult.duelId, duel.id))
    .where(
      and(
        eq(roundResult.userId, userId),
        eq(roundResult.packId, packId),
        gt(roundResult.at, since),
      ),
    );
}
