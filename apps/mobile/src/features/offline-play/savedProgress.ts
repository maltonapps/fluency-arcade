import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import type { QueryClient } from "@tanstack/react-query";
import {
  type PersistedClient,
  type PersistQueryClientOptions,
  persistQueryClientSave,
} from "@tanstack/react-query-persist-client";

import { isSavedRead, SAVED_NAMES, savedFromText } from "./savedReads.ts";

/** The part of `expo-sqlite/kv-store` it uses, passed in so it can be tested without a device. */
interface PhoneStorage {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

/** One account's saved progress, for as long as it is signed in. */
export interface SavedProgress {
  /** For `PersistQueryClientProvider`, which restores it and keeps it up to date. */
  persistOptions: Omit<PersistQueryClientOptions, "queryClient">;
  /** Once it is restored: a best score is otherwise read once per run of the app, so a restored one would hide a newer one. It shows until the new answer is in. */
  restored: () => Promise<void>;
  /** Turns it on: runs `read`, then saves what the app holds. Rejects, with nothing saved, when either fails or it is turned off meanwhile. */
  save: (read: () => Promise<unknown>) => Promise<void>;
  /** Turns it off and removes it from the phone. */
  forget: () => Promise<void>;
}

/**
 * The progress OFFLINE PLAY keeps on the phone for one account, by TanStack
 * Query's own persistence (ADR 0043), under a key that names the account, as
 * the reads' own keys don't. While it is off, the storage reads as empty and
 * takes nothing, so the app is as it was without it.
 */
export function savedProgress(
  queryClient: QueryClient,
  storage: PhoneStorage,
  accountId: string,
  startsOn: boolean,
): SavedProgress {
  const key = `offline-play:${accountId}`;
  let on = startsOn;
  let writing: Promise<unknown> = Promise.resolve();

  /** Kept in the app too for as long as it runs: TanStack Query saves what it holds, and drops an unwatched read after 5 minutes otherwise. */
  const keepReads = (gcTime: number | undefined) => {
    for (const name of SAVED_NAMES) {
      queryClient.setQueryDefaults([name], { gcTime });
    }
  };

  const write = async (text: string) => {
    if (on) {
      const write = storage.setItem(key, text);

      writing = Promise.allSettled([write]);
      await write;
    }
  };

  const persister = createAsyncStoragePersister({
    key,
    storage: {
      getItem: (name) => (on ? storage.getItem(name) : Promise.resolve(null)),
      setItem: (_, text) => write(text),
      removeItem: (name) => storage.removeItem(name),
    },
    deserialize: savedFromText,
  });

  const dehydrateOptions: PersistQueryClientOptions["dehydrateOptions"] = {
    // With data, whatever its last read did: a failed one keeps its last answer.
    shouldDehydrateQuery: ({ queryKey, state }) =>
      on && state.data !== undefined && isSavedRead(queryKey),
    shouldDehydrateMutation: () => false,
  };

  const forget = async () => {
    on = false;
    keepReads(undefined);
    // A write under way would land after the removal.
    await writing;
    await storage.removeItem(key);
  };

  if (on) {
    keepReads(Infinity);
  }

  // Which `save` is the last one asked for; turning it off drops it.
  let asked = 0;

  return {
    persistOptions: { persister, maxAge: Infinity, dehydrateOptions },
    restored: () =>
      queryClient.invalidateQueries({
        queryKey: ["best"],
        refetchType: "none",
      }),
    save: async (read) => {
      const own = (asked += 1);
      const stillAsked = () => {
        if (own !== asked) {
          throw new Error("Turned off while saving");
        }
      };

      await read();
      stillAsked();
      on = true;
      keepReads(Infinity);

      try {
        await persistQueryClientSave({
          queryClient,
          dehydrateOptions,
          // Straight to the phone: the persister above writes later, and says nothing when a write fails.
          persister: {
            ...persister,
            persistClient: (saved: PersistedClient) =>
              write(JSON.stringify(saved)),
          },
        });
        stillAsked();
      } catch (error) {
        await forget();
        throw error;
      }
    },
    forget: async () => {
      asked += 1;
      await forget();
    },
  };
}
