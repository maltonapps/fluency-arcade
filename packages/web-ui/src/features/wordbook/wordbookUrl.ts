import { WORDBOOK } from "@fluency-arcade/core/config/game";
import {
  BOOK_KINDS,
  type BookKind,
  kindWith,
} from "@fluency-arcade/core/features/wordbook/bookKinds";
import {
  byLabel,
  type Label,
  LABELS,
} from "@fluency-arcade/core/features/wordbook/itemLabel";
import { FIRST_SHOWN } from "@fluency-arcade/core/features/wordbook/shownGroups";
import type { Shown } from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  GAMES,
  NO_FILTERS,
  type WordbookFilters,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { type Topic, TOPICS } from "@fluency-arcade/core/packs/topics";

/**
 * What a Wordbook URL names: how many rows each label's group shows and
 * which kind of item the list shows (WORDS or PHRASES), which the server
 * loads, and the search and filters the browser applies. The
 * language pack is not in it: the server reads the chosen one from its
 * cookie (ADR 0011). Nor is an open row: opening one is the browser's alone
 * (`useWordbookNav`).
 */
export type WordbookPlace = {
  shown: Shown;
  kind: BookKind;
  filters: WordbookFilters;
};

/** Where the list's own links lead from a place. */
export interface PlaceLinks {
  /** CLEAR FILTERS: the plain Wordbook, on the same kind. */
  clearHref: string;
  /** The WORDS / PHRASES switch: a kind's groups at their first rows, the search and filters kept. */
  kindHref: (kind: BookKind) => string;
  /** SHOW 20 MORE. */
  moreHref: (label: Label) => string;
}

/** The id of a label's group, which PROGRESS's counts jump to as `#` links. */
export const groupAnchor = (label: Label) => `group-${label}`;

type Params = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

const pick = <T extends string>(
  v: string | undefined,
  values: readonly T[],
  fallback: T,
): T => values.find((x) => x === v) ?? fallback;

/** The Difficulty and Topic choices a pack offers. */
export type PackOffer = {
  tiers: readonly number[];
  topics: readonly Topic[];
};

/** The filters with a Difficulty or Topic the pack doesn't offer (after switching pack) read as ALL. */
export const inPack = (
  filters: WordbookFilters,
  { tiers, topics }: PackOffer,
): WordbookFilters => ({
  ...filters,
  tier:
    filters.tier !== "all" && tiers.includes(filters.tier)
      ? filters.tier
      : "all",
  topic: pick(filters.topic, topics, "all"),
});

/** A whole number from 1 up, or undefined. */
const counting = (v: string | undefined): number | undefined => {
  const n = Number(v);

  return Number.isInteger(n) && n >= 1 ? n : undefined;
};

/**
 * The Wordbook's URL for one place: `/wordbook?kind=phrases&learning=25&q=gato&tier=2`,
 * leaving out WORDS, each group at its first rows and every filter that is unset.
 * It is a URL so the router's own cache and prefetch serve what was already
 * seen, and Back and reload keep it.
 */
export function wordbookHref({ shown, kind, filters }: WordbookPlace): string {
  const params = new URLSearchParams();
  const set = (key: string, value: string, unset: string) => {
    if (value !== unset) {
      params.set(key, value);
    }
  };

  set("kind", kind, BOOK_KINDS[0]);

  for (const label of LABELS) {
    set(label, String(shown[label]), String(WORDBOOK.groupFirst));
  }

  set("q", filters.text, NO_FILTERS.text);
  set("game", filters.game, NO_FILTERS.game);
  set("tier", String(filters.tier), String(NO_FILTERS.tier));
  set("topic", filters.topic, NO_FILTERS.topic);

  const search = params.toString();

  return search ? `/wordbook?${search}` : "/wordbook";
}

/**
 * Reads a Wordbook URL's search params; anything missing or unknown (old
 * tabs, pages and ORDER among them) falls back to each group's first rows,
 * WORDS and no filters. A topic reads as WORDS: only words carry topics.
 */
export function readWordbookUrl(params: Params): WordbookPlace {
  const filters = {
    ...NO_FILTERS,
    text: (first(params.q) ?? "").slice(0, WORDBOOK.searchMax),
    game: pick(first(params.game), GAMES, NO_FILTERS.game),
    tier: counting(first(params.tier)) ?? NO_FILTERS.tier,
    topic: pick(first(params.topic), TOPICS, NO_FILTERS.topic),
  };

  return {
    shown: byLabel((label) =>
      Math.max(
        WORDBOOK.groupFirst,
        counting(first(params[label])) ?? WORDBOOK.groupFirst,
      ),
    ),
    kind: kindWith(
      pick(first(params.kind), BOOK_KINDS, BOOK_KINDS[0]),
      filters,
    ),
    filters,
  };
}

/** The list's links from `asked`, each written by the site's own `hrefOf`. */
export const placeLinks = (
  asked: WordbookPlace,
  hrefOf: (place: WordbookPlace) => string,
): PlaceLinks => ({
  clearHref: hrefOf({
    shown: FIRST_SHOWN,
    kind: asked.kind,
    filters: NO_FILTERS,
  }),
  kindHref: (kind) => hrefOf({ ...asked, shown: FIRST_SHOWN, kind }),
  moreHref: (label) =>
    hrefOf({
      ...asked,
      shown: {
        ...asked.shown,
        [label]: asked.shown[label] + WORDBOOK.groupMore,
      },
    }),
});

/** The address's place, with a Difficulty or Topic the pack doesn't offer read as ALL. */
export function placeOf(
  params: URLSearchParams,
  offer: PackOffer,
): WordbookPlace {
  const { shown, kind, filters } = readWordbookUrl(Object.fromEntries(params));

  return { shown, kind, filters: inPack(filters, offer) };
}
