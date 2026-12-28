import { SETTING_KEYS, WORD_LEVELS } from "@fluency-arcade/core/config/game";
import { recallOrder } from "@fluency-arcade/core/features/arcade/arcadeWords";
import type { ArcadeBook, WordLevel } from "@fluency-arcade/core/game/types";
import { useQuery } from "@tanstack/react-query";

import { wordbookQuery } from "@/features/wordbook/wordbookQuery";

import { storedSetting } from "@fluency-arcade/web-ui/lib/storedSetting.ts";

/** The word level, kept in this browser like the other settings (ADR 0011): 1 until the level check sets it (#1247). */
const wordLevelSetting = storedSetting(
  SETTING_KEYS.wordLevel,
  WORD_LEVELS.map(String),
  "1",
);

/** The level check's word level (`wordLevelFor`). */
export const setWordLevel = (level: WordLevel) => {
  wordLevelSetting.set(String(level));
};

/** The word level kept in this browser. */
export function useWordLevel(): WordLevel {
  const stored = wordLevelSetting.useValue();

  return WORD_LEVELS.find((l) => String(l) === stored) ?? 1;
}

/** What an arcade run deals from, and whether START waits for it. */
export interface ArcadeBookState {
  arcade: ArcadeBook;
  /** An account's Wordbook is still being read: START waits for it, or a quick START would deal a guest's words. */
  waiting: boolean;
}

/**
 * The arcade's words for this pack (#1247): an account's Wordbook most due
 * first, read through TanStack Query as the game opens, and the word level.
 * A guest, and an account whose Wordbook couldn't be read, deal with no
 * Wordbook (`book: null`).
 */
export function useArcadeBook(
  packId: string,
  signedIn: boolean,
): ArcadeBookState {
  const level = useWordLevel();
  const { data, isPending } = useQuery({
    ...wordbookQuery(packId),
    enabled: signedIn,
  });

  return {
    arcade: {
      book: signedIn && data ? recallOrder(data.book.groups) : null,
      level,
    },
    waiting: signedIn && isPending,
  };
}
