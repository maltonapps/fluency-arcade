import { recallOrder } from "@fluency-arcade/core/features/arcade/arcadeWords";
import type { ArcadeBook } from "@fluency-arcade/core/game/types";
import { useQuery } from "@tanstack/react-query";

import { authClient } from "@/features/account/authClient";
import { awaitingRead } from "@/features/account/readLimit";
import { useSettings } from "@/features/settings/SettingsProvider";
import { wordbookQuery } from "@/features/wordbook/wordbookQueries";

/** The Wordbook as the arcade reads it: one retry, as the web's. The ARCADE list asks for it ahead of a game. */
export const arcadeBookQuery = (packId: string) => ({
  ...wordbookQuery(packId),
  retry: 1,
});

/**
 * The arcade's words for this pack (#1247), as the web's `useArcadeBook`:
 * a signed-in account's Wordbook most due first and the device's word
 * level. A guest, and an account whose Wordbook couldn't be read (offline,
 * or no answer in time), deal with no Wordbook (`book: null`). `waiting`
 * while the Wordbook is first asked for, so a quick START doesn't deal a
 * guest's words; a retry that brings it in before GO still deals it.
 */
export function useArcadeBook(packId: string): {
  arcade: ArcadeBook;
  waiting: boolean;
} {
  const signedIn = authClient.useSession().data != null;
  const { wordLevel } = useSettings();
  const { data, isPending, failureCount, isPaused } = useQuery({
    ...arcadeBookQuery(packId),
    enabled: signedIn,
  });

  return {
    arcade: {
      book: signedIn && data ? recallOrder(data.book.groups) : null,
      level: wordLevel,
    },
    waiting: signedIn && awaitingRead({ isPending, failureCount, isPaused }),
  };
}
