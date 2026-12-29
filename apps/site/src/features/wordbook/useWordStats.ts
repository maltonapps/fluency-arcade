import { useEffect, useEffectEvent, useRef } from "react";
import { useFetcher } from "react-router";

import type { clientLoader } from "../../routes/wordStats";
import { wordStatsHref } from "./wordbookPlaces";
import type { WordStats } from "./wordbookReads";

/**
 * An item's stats for its row, read as the row is about to open. Undefined
 * until they have arrived, so the row opens at its full height. After a
 * failed read, opening the row again reads them again.
 */
export function useWordStats({
  packId,
  itemId,
  open,
  pressed,
  given,
}: {
  packId: string;
  itemId: string;
  open: boolean;
  /** Whether a press opened it, not the address. */
  pressed: boolean;
  /** The stats the page came with, for the row its address opens. */
  given: WordStats | undefined;
}) {
  const { load, data, state } = useFetcher<typeof clientLoader>();
  const stats = state === "idle" ? (data ?? given) : undefined;

  // One press is also a hover and a focus, all before `state` says it is reading.
  const reading = useRef(false);

  const read = async () => {
    if (reading.current || (stats && stats !== "failed")) {
      return;
    }

    reading.current = true;

    try {
      await load(wordStatsHref(packId, itemId));
    } finally {
      reading.current = false;
    }
  };
  const readOpened = useEffectEvent(() => {
    // The page came with the stats of the row its address opens, or says they failed.
    if (pressed || !given) {
      void read();
    }
  });

  // For a press the row had no warning of, as a screen reader's.
  useEffect(() => {
    if (open) {
      readOpened();
    }
  }, [open]);

  return {
    stats,
    /** An open row keeps what it shows. */
    onIntent: () => {
      if (!open) {
        void read();
      }
    },
  };
}
