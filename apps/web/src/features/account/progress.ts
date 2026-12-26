import { saveAccountBest } from "@/features/account/server/progress";

import {
  accountOf,
  type AccountProgress,
  bestIn,
  GUEST,
  sendsBest,
  signedIn,
  withBest,
  withBests,
} from "./accountProgress";

/**
 * Best scores, for accounts only (ADR 0008). A guest has none: nothing is
 * tracked, in the browser or in memory. Set from the session as soon as it
 * is known; the account's scores are held here once loaded, and new bests
 * are written to the server.
 */
let progress: AccountProgress = GUEST;

/** Signed out or a guest: no best scores, and nothing is recorded. */
export function setGuestProgress() {
  progress = GUEST;
}

/** The session has this account signed in: its duels and bests are recorded from now on. */
export function setSignedInProgress(account: string) {
  progress = signedIn(progress, account);
}

/** The account a game is played as, null for a guest. Read once per game: TRY AGAIN may send it after another account signed in. */
export const playingAccount = (): string | null => accountOf(progress);

export function setAccountProgress(
  packId: string,
  bests: Record<string, number>,
) {
  progress = withBests(progress, packId, bests);
}

/** The account's best score, or null for a guest and while its bests are still loading. */
export function getBest(packId: string, minigameId: string): number | null {
  return bestIn(progress, packId, minigameId);
}

/** A finished game's score offered as the account's best. */
export type OfferedBest = { packId: string; minigameId: string; score: number };

/** A finished game's score as it goes to the server; null when it can't be a new best. */
export const offeredBest = (best: OfferedBest): OfferedBest | null =>
  sendsBest(progress, best.packId, best.minigameId, best.score) ? best : null;

/** Sends an offered best to the account it was played as, and raises the one held here once it is saved. False when the account didn't take it; rejects offline. */
export async function saveBest(
  account: string,
  best: OfferedBest,
): Promise<boolean> {
  const saved = await saveAccountBest(account, best);

  if (saved) {
    progress = withBest(
      progress,
      account,
      best.packId,
      best.minigameId,
      best.score,
    );
  }

  return saved;
}
