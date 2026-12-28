import { duelsAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { loadMadeUp } from "@fluency-arcade/core/packs/index";
import { queryOptions } from "@tanstack/react-query";

import { api } from "@/features/account/api";

const isPlayed = (body: unknown): body is { played: boolean } =>
  typeof body === "object" &&
  body != null &&
  "played" in body &&
  typeof body.played === "boolean";

/**
 * Whether the account has any game yet, in any pack (`GET /api/duels`), for
 * the first screen's level check. Asked once per launch, never again on
 * focus or reconnect: a failure shows the hub at once rather than retrying,
 * and no later answer can swap the check in over it. Kept for each account
 * apart, so one account's answer is never remembered as another's (#1440).
 */
export const playedQuery = (accountId: string | null) =>
  queryOptions({
    queryKey: ["played", accountId],
    queryFn: async (): Promise<boolean> => {
      const body: unknown = await (await api(duelsAddress())).json();

      if (!isPlayed(body)) {
        throw new Error("Not a played answer");
      }

      return body.played;
    },
    retry: false,
    // With no connection it fails at once, not paused until there is one: the hub waits for it.
    networkMode: "always",
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

/** The pack's made-up words for the level check, from the app's own bundle: they never change while it runs. */
export const madeUpQuery = (packId: string) =>
  queryOptions({
    queryKey: ["madeUp", packId],
    queryFn: (): Promise<string[]> => loadMadeUp(packId),
    // From the app itself: no connection to wait for.
    networkMode: "always",
    staleTime: Infinity,
  });
