import { FIRST_SHOWN } from "@fluency-arcade/core/features/wordbook/shownGroups";
import { useSyncExternalStore } from "react";

import { parseMemory, storedMemory } from "@/features/wordbook/wordbookMemory";

import {
  type PackOffer,
  type WordbookPlace,
} from "@fluency-arcade/web-ui/features/wordbook/wordbookUrl.ts";

const onStorage = (changed: () => void) => {
  window.addEventListener("storage", changed);

  return () => window.removeEventListener("storage", changed);
};

/**
 * The Wordbook in the search and filters this browser remembers for the pack
 * (`wordbookMemory`), on WORDS with each group at its first rows: what a link into it
 * leads to. The server, which has no browser storage, renders it unfiltered.
 */
export function useWordbookMemory(
  packId: string,
  offer: PackOffer,
): WordbookPlace {
  const stored = useSyncExternalStore(
    onStorage,
    () => storedMemory(packId),
    () => null,
  );

  return {
    shown: FIRST_SHOWN,
    kind: "words",
    filters: parseMemory(stored, offer),
  };
}
