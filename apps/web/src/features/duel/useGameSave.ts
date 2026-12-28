import type { DuelRecord } from "@fluency-arcade/core/features/duel/duelSchema";
import {
  gameSaver,
  type SaveAction,
} from "@fluency-arcade/core/features/duel/gameSave";
import { useState } from "react";

import {
  type OfferedBest,
  offeredBest,
  playingAccount,
} from "../account/progress";
import { sendGame } from "./history";

/**
 * Saves a screen's games to the account, each step dispatched to the game's
 * reducer, so its game over tells a new best only once it is saved and says
 * when the game wasn't (#1396). `retry` is its TRY AGAIN.
 */
export function useGameSave(dispatch: (action: SaveAction) => void) {
  const [saver] = useState(() => gameSaver(dispatch));

  const save = ({
    startedAt,
    record,
    best,
    after,
  }: {
    startedAt: number;
    /** Null for a game that keeps no word history. */
    record: DuelRecord | null;
    /** A finished game's score; null for one left before game over, or that keeps no best. */
    best: OfferedBest | null;
    /** What to read again once the send has ended, whether it got through or not. */
    after: () => Promise<void>;
  }) => {
    // Read here, not in `send`: TRY AGAIN runs that again, when another account may have signed in.
    const account = playingAccount();
    const offered = best && offeredBest(best);

    void saver.save({
      startedAt,
      best: offered?.score ?? null,
      send: () => sendGame(account, record, offered),
      after,
    });
  };

  return { save, retry: () => void saver.retry() };
}
