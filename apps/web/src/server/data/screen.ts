import type { ProviderId } from "@fluency-arcade/core/features/account/providers";
import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";
import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
import { WORDBOOK_TAG } from "@fluency-arcade/server/cacheTags";
import { premiumOnSale } from "@fluency-arcade/server/features/premium/data/premium";
import { readMissedCount } from "@fluency-arcade/server/features/wordbook/data/wordbookItems";
import { readShownProviders } from "@fluency-arcade/server/socialProviders";
import { cacheLife, cacheTag } from "next/cache";

import { loadDailyStatus } from "../../features/daily/server/data/dailyPage";
import { readChosenPack } from "../../features/language/server/chosenPack";
import { loadBests } from "./bestsPage";
import { type AccountUser, getCurrentUser } from "./user";

import "server-only";

/** The account's figures in the chosen pack, read once the session is known. */
export type AccountStats = {
  /** The best scores, by minigame id (ADR 0008). */
  bests: Record<string, number>;
  /** How many items are missed, for the account menu's Wordbook row. */
  missedCount: number;
  /** Today's daily challenge, for the account menu's DAILY row. */
  daily: DailyStatus;
};

/** What every screen gets of the player's account in its first render. */
export type ScreenAccount = {
  /** Null for a guest. */
  user: AccountUser | null;
  /**
   * The account's figures, streamed after the rest (#1162): read with `use()`
   * inside a Suspense of their own, or awaited on the server. Null for a guest.
   */
  stats: Promise<AccountStats | null>;
  /** The sign-in providers shown on the sign-in panel and the account page's methods, in order. */
  shownProviders: ProviderId[];
  /** Whether premium shows: the account menu's PREMIUM row (ADR 0040). */
  premiumShown: boolean;
};

/** What a page's Suspense hole reads for its screen: the chosen pack and the account. */
export type Screen = {
  /** The pack the `wd-pack` cookie names; null before a language is chosen (ADR 0011). */
  packId: string | null;
  account: ScreenAccount;
};

/** `readMissedCount`, private and updated with the Wordbook when a duel is recorded. */
async function loadMissedCount(userId: string, packId: string) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  return readMissedCount(userId, packId);
}

/** The account's figures in a pack, read in parallel. */
async function loadStats(
  userId: string,
  packId: string,
): Promise<AccountStats> {
  const [bests, missedCount, daily] = await Promise.all([
    loadBests(userId, packId),
    loadMissedCount(userId, packId),
    loadDailyStatus(userId, packId),
  ]);

  return { bests, missedCount, daily };
}

/**
 * The chosen pack and the signed-in player's account, read once the session
 * is known. The account's figures are one more database round, so they come
 * as a promise the screen streams in after the rest (#1162).
 */
export async function loadScreen(): Promise<Screen> {
  const [packId, user] = await Promise.all([
    readChosenPack(),
    getCurrentUser(),
  ]);

  const shownProviders = readShownProviders();
  const premiumShown = premiumOnSale();

  if (!user) {
    return {
      packId,
      account: {
        user: null,
        stats: Promise.resolve(null),
        shownProviders,
        premiumShown,
      },
    };
  }

  const stats = loadStats(user.id, shownPackId(packId));

  return {
    packId,
    account: { user, stats, shownProviders, premiumShown },
  };
}
