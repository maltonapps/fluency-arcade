/**
 * The Wordbook's queries for its entries and counts. Not a cached screen read
 * like the rest of `data/`: `wordbookGroups.ts` calls these for the web page
 * (cached in `wordbookPage.ts`), the mobile app's route (`wordbookRead.ts`)
 * and the Anki export.
 */
import type {
  WordbookEntry,
  WordbookKind,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import { PROMPT_KINDS } from "@fluency-arcade/core/game/minigames/shared/ids";
import { type SQL, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { getDb } from "../../../../server/db";
import { itemStat, roundResult } from "../../../../server/schema";
import { mine } from "./wordbookItems";

import "server-only";

// One item's totals across its prompt kinds, for a query grouped by item id
// (or reading one item's rows, as the opened row's stats do).
export const right = sql<number>`sum(${itemStat.right})::int`;
export const misses = sql<number>`sum(${itemStat.wrong} + ${itemStat.timeouts})::int`;
const timeouts = sql<number>`sum(${itemStat.timeouts})::int`;

export const firstSeenAt = sql`min(${itemStat.firstSeenAt})`.mapWith(
  itemStat.firstSeenAt,
);
const lastMissedAt = sql`max(${itemStat.lastMissedAt})`.mapWith(
  itemStat.lastMissedAt,
);
const miss = alias(roundResult, "miss");
const lastRight = alias(roundResult, "last_right");
/** The round log of the item stat row's item and prompt kind, for a round-log alias. */
const sameItem = (
  r: typeof miss | typeof lastRight,
) => sql`${r.userId} = ${itemStat.userId} and ${r.packId} = ${itemStat.packId}
  and ${r.itemId} = ${itemStat.itemId} and ${r.promptKind} = ${itemStat.promptKind}`;
/**
 * The item stat row's run, `missRun` in SQL: the misses after its latest
 * right answer (newest first by time, then id, as the log is read), or all of
 * them if it was never right. A last outcome that was right needs no lookup.
 */
const run = sql<number>`case when ${itemStat.lastOutcome} = 'correct' then 0 else (
  select count(*)::int from ${roundResult} ${miss}
  left join lateral (
    select ${lastRight.at}, ${lastRight.id} from ${roundResult} ${lastRight}
    where ${sameItem(lastRight)} and ${lastRight.outcome} = 'correct'
    order by ${lastRight.at} desc, ${lastRight.id} desc limit 1
  ) ${sql.identifier("last")} on true
  where ${sameItem(miss)} and ${miss.outcome} <> 'correct'
    and ("last"."id" is null or (${miss.at}, ${miss.id}) > ("last"."at", "last"."id"))
) end`;
/** The item's per-prompt-kind totals and runs, as one JSON array, so a page needs no second query. */
const kinds = sql<WordbookKind[]>`json_agg(json_build_object(
  'kind', ${itemStat.promptKind}, 'right', ${itemStat.right}, 'wrong', ${itemStat.wrong}, 'timeouts', ${itemStat.timeouts},
  'run', ${run}
))`;

/**
 * An item's mean answer time over its whole round log (answered rounds only:
 * avg skips nulls). The rows and the opened row's AVERAGE both read this, so
 * one item shows one number.
 */
const averageOf = (userId: string, packId: string, itemId: SQL | string) => sql<
  number | null
>`(
  select avg(${roundResult.answerMs})::float8 from ${roundResult}
  where ${roundResult.userId} = ${userId} and ${roundResult.packId} = ${packId} and ${roundResult.itemId} = ${itemId}
)`;

/** An item's rows in `PROMPT_KINDS` order, as the wordbook shows them. */
const inKindOrder = (kinds: WordbookKind[]) =>
  [...kinds].sort(
    (a, b) => PROMPT_KINDS.indexOf(a.kind) - PROMPT_KINDS.indexOf(b.kind),
  );

/** Every item's totals for an account in one pack, grouped by item in the database. */
function entriesQuery(userId: string, packId: string, ids: Set<string>) {
  const averageMs = averageOf(userId, packId, sql`${itemStat.itemId}`);

  return getDb()
    .select({
      itemId: itemStat.itemId,
      right,
      misses,
      timeouts,
      firstSeenAt,
      lastMissedAt,
      averageMs,
      kinds,
    })
    .from(itemStat)
    .where(mine(userId, packId, ids))
    .groupBy(itemStat.itemId);
}

/** Every item an account has been asked in one pack (`ids`, `loadItemIds`), in no order: the Wordbook's list labels and groups them. */
export async function loadEntries(
  userId: string,
  packId: string,
  ids: Set<string>,
): Promise<WordbookEntry[]> {
  const rows = await entriesQuery(userId, packId, ids);

  return rows.map((r) => ({ ...r, kinds: inKindOrder(r.kinds) }));
}
