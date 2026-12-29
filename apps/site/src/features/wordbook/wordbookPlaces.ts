import {
  wordbookHref,
  type WordbookPlace,
} from "@fluency-arcade/web-ui/features/wordbook/wordbookUrl.ts";

import { COURSE_PARAM, withCourse } from "../account/courseLink.ts";

/** The address's parameter that names the open row's item. */
const OPEN_PARAM = "open";

/** The parameter of `/wordbook/stats` that names the item. */
const ITEM_PARAM = "item";

const withParam = (path: string, name: string, value: string) =>
  `${path}${path.includes("?") ? "&" : "?"}${name}=${encodeURIComponent(value)}`;

/** The Wordbook at a place, with its open row and the course its address asked for. */
export const wordbookPlaceHref = (
  place: WordbookPlace,
  open: string | null,
  asked: string | null,
) => {
  const href = wordbookHref(place);

  return withCourse(open ? withParam(href, OPEN_PARAM, open) : href, asked);
};

/** The item whose row the address opens; null for none. */
export const openedIn = (params: URLSearchParams) =>
  params.get(OPEN_PARAM) || null;

/** An item's stats, for its opened row (`routes/wordStats.ts`). */
export const wordStatsHref = (packId: string, itemId: string) =>
  withCourse(withParam("/wordbook/stats", ITEM_PARAM, itemId), packId);

export const statsItemIn = (params: URLSearchParams) =>
  params.get(ITEM_PARAM) ?? "";

/**
 * Whether going from one of the Wordbook's or a word's addresses to another
 * reads again: only for another course or word, or for the same address,
 * which is RETRY's. Every item is in the browser, which searches, filters
 * and opens them, and so is a word's every answer, which it cuts to the
 * range and games.
 */
export const readsAgain = (from: URL, to: URL) =>
  from.href === to.href ||
  from.pathname !== to.pathname ||
  from.searchParams.get(COURSE_PARAM) !== to.searchParams.get(COURSE_PARAM);
