import {
  GAMES,
  isFiltering,
  NO_FILTERS,
  type WordbookFilters,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { TOPICS } from "@fluency-arcade/core/packs/topics";

import { inPack, type PackOffer } from "./wordbookUrl.ts";

/** One key per language pack, and per `account` where the site names it: the whole Wordbook keeps one search and filters. */
const keyOf = (packId: string, account?: string) =>
  `word-duel:wordbook:${packId}${account ? `:${account}` : ""}`;

const pick = <T extends string>(
  v: unknown,
  values: readonly T[],
  fallback: T,
): T => values.find((x) => x === v) ?? fallback;

/**
 * The search and filters a stored string says, with anything unreadable or
 * out of range (a tier or topic the pack doesn't offer) falling back to unset.
 */
export function parseMemory(
  raw: string | null,
  offer: PackOffer,
): WordbookFilters {
  let v: unknown;

  try {
    v = raw ? JSON.parse(raw) : null;
  } catch {
    return NO_FILTERS;
  }

  if (typeof v !== "object" || v === null) {
    return NO_FILTERS;
  }

  const r = v as Record<string, unknown>;

  return inPack(
    {
      ...NO_FILTERS,
      text: typeof r.text === "string" ? r.text : "",
      game: pick(r.game, GAMES, "all"),
      tier: typeof r.tier === "number" ? r.tier : "all",
      topic: pick(r.topic, TOPICS, "all"),
    },
    offer,
  );
}

/** The stored string for one pack, for `parseMemory`; null when none or storage is blocked. */
export function storedMemory(packId: string, account?: string): string | null {
  try {
    return window.localStorage.getItem(keyOf(packId, account));
  } catch {
    return null;
  }
}

/** Remembers the Wordbook's search and filters for a pack, or forgets them (null, or all unset). */
export function writeMemory(
  packId: string,
  filters: WordbookFilters | null,
  account?: string,
): void {
  try {
    const key = keyOf(packId, account);

    if (!filters || !isFiltering(filters)) {
      window.localStorage.removeItem(key);
    } else {
      const { text, game, tier, topic } = filters;

      window.localStorage.setItem(
        key,
        JSON.stringify({ text, game, tier, topic }),
      );
    }
  } catch {
    // Blocked storage: the Wordbook starts fresh each visit, as before.
  }
}
