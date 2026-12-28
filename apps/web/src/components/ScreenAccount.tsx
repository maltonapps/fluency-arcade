"use client";

import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
import * as Sentry from "@sentry/nextjs";
import { createContext, type ReactNode, Suspense, use, useEffect } from "react";

import {
  setAccountProgress,
  setGuestProgress,
  setSignedInProgress,
} from "@/features/account/progress";
import type { AccountStats, Screen, ScreenAccount } from "@/server/data/screen";

import { ChosenPackProvider } from "../features/language/ChosenPack";

const ScreenAccountContext = createContext<ScreenAccount | null>(null);

/**
 * What a page's Suspense hole read on the server for every screen under it:
 * the chosen pack (ADR 0011) and the player's account, there in the first
 * render. The account's best scores also go to `progress` once they stream
 * in, which a finished game's score is offered as a new best through.
 */
export function ScreenProvider({
  packId,
  account,
  children,
}: Screen & { children: ReactNode }) {
  const userId = account.user?.id ?? null;

  useEffect(() => {
    // Browser error reports carry the account id, nothing else about the player (ADR 0020).
    Sentry.setUser(userId ? { id: userId } : null);

    if (!userId) {
      setGuestProgress();

      return;
    }

    // Signed in: duels and bests are recorded whether or not the bests loaded.
    setSignedInProgress(userId);
  }, [userId]);

  return (
    <ChosenPackProvider packId={packId}>
      <ScreenAccountContext value={account}>{children}</ScreenAccountContext>
      {userId && (
        <Suspense fallback={null}>
          <AccountBests
            userId={userId}
            stats={account.stats}
            packId={shownPackId(packId)}
          />
        </Suspense>
      )}
    </ChosenPackProvider>
  );
}

/** Hands the account's best scores to `progress` once they stream in; draws nothing. */
function AccountBests({
  userId,
  stats,
  packId,
}: {
  userId: string;
  stats: Promise<AccountStats | null>;
  packId: string;
}) {
  const loaded = use(stats);

  useEffect(() => {
    if (loaded) {
      // A child's effect runs before its parent's, so this marks the session signed in too.
      setSignedInProgress(userId);
      setAccountProgress(packId, loaded.bests);
    }
  }, [userId, packId, loaded]);

  return null;
}

/** The player's account as the server read it. Only under a `ScreenProvider`, inside a page's Suspense hole. */
export function useScreenAccount(): ScreenAccount {
  const account = use(ScreenAccountContext);

  if (!account) {
    throw new Error("useScreenAccount needs a ScreenProvider");
  }

  return account;
}
