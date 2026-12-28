import { lessonsReadFromJson } from "@fluency-arcade/core/features/lessons/lessonsJson";
import { premiumFromJson } from "@fluency-arcade/core/features/premium/premium";
import {
  rowKeys,
  SHOWN_BREAKDOWNS,
} from "@fluency-arcade/core/features/progress-page/breakdown";
import { breakdownFromJson } from "@fluency-arcade/core/features/progress-page/breakdownJson";
import {
  offeredIds,
  offeredRows,
} from "@fluency-arcade/core/features/progress-page/offeredRows";
import { progressFromJson } from "@fluency-arcade/core/features/progress-page/progressJson";
import { isStoryRead } from "@fluency-arcade/core/features/story/storyRead";
import { isMissedLists } from "@fluency-arcade/core/features/study/missedLists";
import {
  appWordbookFromJson,
  wordStatsFromJson,
} from "@fluency-arcade/core/features/wordbook/wordbookJson";
import { isDueCards } from "@fluency-arcade/core/game/fsrs/dueCards";
import { isCount, isRecord } from "@fluency-arcade/core/lib/jsonGuards";
import { isPackId, loadPack } from "@fluency-arcade/core/packs/index";
import type { QueryKey } from "@tanstack/react-query";
import type { PersistedClient } from "@tanstack/react-query-persist-client";

/** An answer that is stored as it was sent, checked by its guard. */
const checked =
  <T>(is: (v: unknown) => v is T) =>
  (v: unknown) =>
    is(v) ? v : null;

/** BREAKDOWN's rows as this app lists them for the pack, whose words name them. */
async function breakdownOf(v: unknown, [, packId, , by]: QueryKey) {
  const shown = SHOWN_BREAKDOWNS.find((b) => b === by);

  if (typeof packId !== "string" || !isPackId(packId) || !shown) {
    return null;
  }

  const offered = offeredIds(offeredRows(await loadPack(packId)));

  return breakdownFromJson(v, rowKeys(shown, offered));
}

/**
 * The account's reads OFFLINE PLAY keeps on the phone, by the first word of
 * their query key, each with the check its server's answer goes through: a
 * saved one goes through it again, which makes its days dates and finds one
 * an older app saved in another shape (null). Premium is among them, so the
 * last answer stands offline.
 */
const SAVED = new Map<unknown, (answer: unknown, key: QueryKey) => unknown>([
  ["premium", premiumFromJson],
  ["best", checked(isCount)],
  ["due", checked(isDueCards)],
  ["missed", checked(isMissedLists)],
  ["wordbook", appWordbookFromJson],
  ["word-stats", wordStatsFromJson],
  ["progress", progressFromJson],
  ["breakdown", breakdownOf],
  ["story", checked(isStoryRead)],
  ["lessons", lessonsReadFromJson],
]);

export const SAVED_NAMES = [...SAVED.keys()];

export const isSavedRead = (key: QueryKey) => SAVED.has(key.at(0));

/** Whether stored text is what TanStack Query saved, as far as reading it needs. */
const isPersistedClient = (v: unknown): v is PersistedClient =>
  isRecord(v) &&
  isCount(v.timestamp) &&
  isRecord(v.clientState) &&
  Array.isArray(v.clientState.mutations) &&
  Array.isArray(v.clientState.queries) &&
  v.clientState.queries.every(
    (q) => isRecord(q) && Array.isArray(q.queryKey) && isRecord(q.state),
  );

/**
 * The saved progress from its stored text, each answer read again by its
 * check and left out if it no longer fits. One whose last read had failed
 * is a plain answer again: the failure was another day's.
 */
export async function savedFromText(text: string): Promise<PersistedClient> {
  const saved: unknown = JSON.parse(text);

  if (!isPersistedClient(saved)) {
    throw new Error("Not saved progress");
  }

  const queries = await Promise.all(
    saved.clientState.queries.map(async (query) => {
      const { queryKey, state } = query;
      const data = await SAVED.get(queryKey.at(0))?.(state.data, queryKey);

      return data == null
        ? []
        : [
            {
              ...query,
              state: {
                ...state,
                data,
                status: "success" as const,
                error: null,
              },
            },
          ];
    }),
  );

  return {
    ...saved,
    clientState: { ...saved.clientState, queries: queries.flat() },
  };
}
