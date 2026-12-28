import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import Storage from "expo-sqlite/kv-store";
import { type ReactNode, useEffect, useEffectEvent, useState } from "react";

import { usePremium } from "@/features/premium/usePremium";
import { useSettings } from "@/features/settings/SettingsProvider";

import { readProgress } from "./readProgress";
import { savedProgress } from "./savedProgress";
import { SavedProgressContext, useOfflinePlay } from "./useOfflinePlay";

/** How old saved progress may get before the app, in front and online, reads it again. */
const HOUR_MS = 60 * 60 * 1000;

/**
 * The signed-in account's progress as OFFLINE PLAY saved it (#1472, ADR
 * 0043), restored before any screen reads, and kept up to date. Give it the
 * account as its `key`: each account has its own saved progress.
 */
export function OfflinePlayProvider({
  accountId,
  children,
}: {
  /** Undefined while signed out, when there is nothing to restore. */
  accountId: string | undefined;
  children: ReactNode;
}) {
  const queryClient = useQueryClient();
  const { offlinePlay } = useSettings();
  const [saved] = useState(() =>
    savedProgress(
      queryClient,
      Storage,
      accountId ?? "",
      accountId != null && offlinePlay.includes(accountId),
    ),
  );

  return (
    <SavedProgressContext value={saved}>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={saved.persistOptions}
        onSuccess={saved.restored}
      >
        {accountId != null && <UpToDate accountId={accountId} />}
        {children}
      </PersistQueryClientProvider>
    </SavedProgressContext>
  );
}

/**
 * While OFFLINE PLAY is on, reads what is over an hour old again whenever the
 * app comes to the front or the language changes, and turns it off once the
 * server says the account's premium has ended.
 */
function UpToDate({ accountId }: { accountId: string }) {
  const queryClient = useQueryClient();
  const { packId } = useSettings();
  const { on, change } = useOfflinePlay();
  const { data: premium } = usePremium();
  // Offline the saved answer stands; not read at all, nothing is known.
  const ended = on && premium != null && !(premium.onSale && premium.premium);
  const turnOff = useEffectEvent(() => change(false));

  useEffect(() => {
    if (ended) {
      turnOff();
    }
  }, [ended]);

  // Asked for on every return to the app (TanStack Query's focus); the hour is each read's own.
  useQuery({
    queryKey: ["offline-play", accountId, packId],
    queryFn: async () => {
      if (packId != null) {
        await readProgress(queryClient, packId, { staleTime: HOUR_MS });
      }

      return true;
    },
    enabled: on && !ended && packId != null,
    retry: false,
  });

  return null;
}
