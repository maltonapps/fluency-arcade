/**
 * The Wordbook's read for an opened row's details. Not a cached screen read like the
 * rest of `data/`: the word stats route (`/api/packs/[packId]/words/[itemId]/stats`)
 * serves it, and TanStack Query keeps it in the browser; the word stats page
 * (`wordStatsPage.ts`) reads the round log behind it.
 */
import { WORDBOOK } from "@fluency-arcade/core/config/game";
import { wordLanes } from "@fluency-arcade/core/features/wordbook/speedLanes";
import type { WordbookDetail } from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  itemRecall,
  labelItems,
} from "@fluency-arcade/core/features/wordbook/wordbookLabels";
import { rightRun } from "@fluency-arcade/core/features/wordbook/wordbookRun";
import type { LoggedRound } from "@fluency-arcade/core/features/wordbook/wordHistory";
import type { AnswerRow } from "@fluency-arcade/core/game/fsrs/dueCards";
import { isPackId } from "@fluency-arcade/core/packs/index";
import { and, desc, eq } from "drizzle-orm";

import { getDb } from "../../../../server/db";
import { duel, itemStat, roundResult } from "../../../../server/schema";
import { loadItemIds } from "./wordbookItems";
import { firstSeenAt, misses, right } from "./wordbookTotals";

/** One round of an item's log with its duel's game, direction and how it was answered, and a flashcard's rating. */
export type ItemRound = LoggedRound & Pick<AnswerRow, "rating" | "answerBy">;

/**
 * One item's round log, newest first (up to `WORDBOOK.roundsRead` rounds),
 * each round with its duel's game and direction, and its details: its
 * STREAK, recall chance, all-time counts, first answer, label, speed lanes
 * and the answers the mobile app's word stats page (#1049) cuts to its
 * range. Null for an item never answered. The caller checks the account,
 * pack and item first.
 */
async function readItem(
  userId: string,
  packId: string,
  itemId: string,
): Promise<{ detail: WordbookDetail; rounds: ItemRound[] } | null> {
  // The round log and the item's totals don't depend on each other.
  const [rounds, totals] = await Promise.all([
    getDb()
      .select({
        at: roundResult.at,
        minigame: duel.minigameId,
        direction: duel.direction,
        kind: roundResult.promptKind,
        outcome: roundResult.outcome,
        answerMs: roundResult.answerMs,
        given: roundResult.given,
        rating: roundResult.rating,
        answerBy: duel.answerBy,
      })
      .from(roundResult)
      .innerJoin(duel, eq(duel.id, roundResult.duelId))
      .where(
        and(
          eq(roundResult.userId, userId),
          eq(roundResult.packId, packId),
          eq(roundResult.itemId, itemId),
        ),
      )
      .orderBy(desc(roundResult.at), desc(roundResult.id))
      .limit(WORDBOOK.roundsRead),
    getDb()
      .select({
        right,
        misses,
        firstSeenAt,
      })
      .from(itemStat)
      .where(
        and(
          eq(itemStat.userId, userId),
          eq(itemStat.packId, packId),
          eq(itemStat.itemId, itemId),
        ),
      ),
  ]);
  const item = totals.at(0);

  // Totals over no item stats are one row of nulls: an item never answered.
  if (!item || rounds.length === 0) {
    return null;
  }

  const now = new Date();
  const label = labelItems(
    rounds.map((r) => ({
      itemId,
      promptKind: r.kind,
      outcome: r.outcome,
      at: r.at,
      rating: r.rating,
      answerBy: r.answerBy,
    })),
    now,
  ).at(0)?.label;

  return {
    detail: {
      rightInARow: rightRun(rounds.map((r) => r.outcome)),
      recall: itemRecall(
        rounds.map((r) => ({
          promptKind: r.kind,
          outcome: r.outcome,
          at: r.at,
          rating: r.rating,
          answerBy: r.answerBy,
        })),
        now,
      ),
      right: item.right,
      total: item.right + item.misses,
      firstSeenAt: item.firstSeenAt,
      label: label?.label ?? null,
      answers: rounds.map(({ at, minigame, direction, outcome, answerMs }) => ({
        at,
        minigame,
        direction,
        outcome,
        answerMs,
      })),
      lanes: wordLanes(rounds, now),
    },
    rounds,
  };
}

/**
 * One item's details and round log (`readItem`). Null for an unknown pack,
 * an item that isn't in the pack or one never answered; the caller has read
 * the session.
 */
export async function readWordbookItem(
  userId: string,
  packId: unknown,
  itemId: unknown,
) {
  if (
    !isPackId(packId) ||
    typeof itemId !== "string" ||
    !(await loadItemIds(packId)).has(itemId)
  ) {
    return null;
  }

  return readItem(userId, packId, itemId);
}

/** One item's details from the account's round log, for the word stats route; null as `readWordbookItem`. */
export async function loadWordbookItem(
  userId: string,
  packId: unknown,
  itemId: unknown,
): Promise<WordbookDetail | null> {
  return (await readWordbookItem(userId, packId, itemId))?.detail ?? null;
}
