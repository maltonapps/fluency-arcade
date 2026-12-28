import {
  useIsMutating,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { createContext, use } from "react";

import { authClient } from "@/features/account/authClient";
import { useSettings } from "@/features/settings/SettingsProvider";

import { readProgress } from "./readProgress";
import type { SavedProgress } from "./savedProgress";

/** The signed-in account's saved progress; null above `OfflinePlayProvider`. */
export const SavedProgressContext = createContext<SavedProgress | null>(null);

const CHANGE = ["offline-play"] as const;

function useSavedProgress(): SavedProgress {
  const saved = use(SavedProgressContext);

  if (!saved) {
    throw new Error("OFFLINE PLAY needs an OfflinePlayProvider above it");
  }

  return saved;
}

/** OFFLINE PLAY for the signed-in account: whether it is on, and turning it on or off. */
export function useOfflinePlay() {
  const queryClient = useQueryClient();
  const saved = useSavedProgress();
  const { packId, offlinePlay, setOfflinePlay } = useSettings();
  const accountId = authClient.useSession().data?.user.id;
  const { mutate, isError } = useMutation({
    mutationKey: CHANGE,
    // One change at a time, the last one asked for staying.
    scope: { id: "offline-play" },
    // With no connection, turning it on fails at once, and turning it off needs none.
    networkMode: "always",
    mutationFn: async (on: boolean) => {
      if (!on) {
        await saved.forget();
      } else if (packId != null) {
        await saved.save(() =>
          readProgress(queryClient, packId, {
            staleTime: 0,
            retry: 1,
            networkMode: "always",
          }),
        );
      }
    },
    onSuccess: (_, on) => {
      if (accountId != null) {
        setOfflinePlay(accountId, on);
      }
    },
  });

  return {
    on: accountId != null && offlinePlay.includes(accountId),
    /** While a change is on its way, one started before this screen opened included. */
    busy: useIsMutating({ mutationKey: CHANGE }) > 0,
    failed: isError,
    change: mutate,
  };
}

/**
 * Drops everything read for the account as it signs out or is deleted: from
 * the app and, with OFFLINE PLAY on, from the phone. Not `clear()`, which
 * would also drop a daily reminder change still waiting to run.
 */
export function useDropReads() {
  const queryClient = useQueryClient();
  const saved = useSavedProgress();

  return async () => {
    // Asked first, so the reads dropped here aren't saved as none.
    const forgotten = saved.forget();

    queryClient.removeQueries();

    try {
      await forgotten;
    } catch {
      // The storage can't be written: what stays there is under this account's own key, so no other is given it.
    }
  };
}
