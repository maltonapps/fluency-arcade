import type { SpeedRange } from "@fluency-arcade/core/features/wordbook/speedLanes";
import {
  chipGames,
  gamesParam,
} from "@fluency-arcade/core/features/wordbook/speedParams";

import { readWordbookUrl, wordbookHref } from "./wordbookUrl.ts";

type Params = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => [v].flat().at(0);

/**
 * The Wordbook list a word stats page was opened from: its search params
 * (search, filters, shown rows), read and written the Wordbook's own way so
 * only its own place survives; empty for the plain list.
 */
export function listOf(search: string): string {
  const href = wordbookHref(
    readWordbookUrl(Object.fromEntries(new URLSearchParams(search))),
  );

  return href.split("?").at(1) ?? "";
}

/** The list a word stats page URL carries (`?list=`), so BACK and its links keep it. */
export const readList = (params: Params) => listOf(first(params.list) ?? "");

/** Where a word stats page's BACK goes: the list it was opened from. */
export const listBack = (list: string) =>
  list ? `/wordbook?${list}` : "/wordbook";

const withList = (path: string, query: string[][], list: string) => {
  const search = new URLSearchParams([
    ...query,
    ...(list ? [["list", list]] : []),
  ]).toString();

  return search ? `${path}?${search}` : path;
};

/** A word stats page's address at 30 DAYS and every game, from the Wordbook list `list` (MORE ›). */
export const wordStatsPath = (itemId: string, list = "") =>
  withList(`/wordbook/words/${encodeURIComponent(itemId)}`, [], list);

/**
 * A word stats page's address (#647): the item, its time range and the
 * games chosen for the compare chart (`gameKey`s), each left out at its
 * default (30 DAYS, every game), and the Wordbook list it came from. The
 * pack is the chosen pack's cookie, as on `/wordbook`.
 */
export function wordStatsHref(
  itemId: string,
  range: SpeedRange,
  chosen: readonly string[],
  keys: readonly string[],
  list: string,
) {
  const games = gamesParam(chosen, keys);

  return withList(
    `/wordbook/words/${encodeURIComponent(itemId)}`,
    [
      ...(range === "30d" ? [] : [["range", range]]),
      ...(games === undefined ? [] : [["games", games]]),
    ],
    list,
  );
}

/** Where a compare chip leads: its game turned off or on. Null for the last game on, which stays on. */
export function chipHref(
  itemId: string,
  range: SpeedRange,
  chosen: readonly string[],
  keys: readonly string[],
  key: string,
  list: string,
) {
  const next = chipGames(chosen, keys, key);

  return next && wordStatsHref(itemId, range, next, keys, list);
}

/** The item id in a word stats page's route, which Next.js hands over percent-encoded; null for a broken encoding, which is not found. */
export function readItemId(segment: string): string | null {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}
