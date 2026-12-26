import { saveAccountBest } from "@/features/account/server/progress";

import {
  type AccountProgress,
  bestIn,
  GUEST,
  sendsBest,
  sendsDuel,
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

/** The session has a signed-in account: its duels and bests are recorded from now on. */
export function setSignedInProgress() {
  progress = signedIn(progress);
}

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

/** Sends an offered best, and raises the one held here once it is saved. False when no account took it; rejects offline. */
export async function saveBest(best: OfferedBest): Promise<boolean> {
  const saved = await saveAccountBest(best);

  if (saved) {
    progress = withBest(progress, best.packId, best.minigameId, best.score);
  }

  return saved;
}

/** Whether a duel with this many rounds goes to word history: signed in, and at least one round. */
export function recordsDuel(rounds: number): boolean {
  return sendsDuel(progress, rounds);
}
