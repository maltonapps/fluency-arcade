import { bestAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { type QueryClient, queryOptions } from "@tanstack/react-query";

import { readerOf } from "@/features/account/accountReads";
import { api, saveAs } from "@/features/account/api";

/**
 * The account's best score in one minigame of a pack, 0 with none yet, as
 * it was when the app first asked.
 */
export const bestQuery = (packId: string, minigameId: string) =>
  queryOptions({
    queryKey: ["best", packId, minigameId],
    queryFn: async ({ client, queryKey }): Promise<number> => {
      const response = await api(bestAddress(packId, minigameId));
      const body: unknown = await response.json();

      if (
        body === null ||
        typeof body !== "object" ||
        !("best" in body) ||
        typeof body.best !== "number"
      ) {
        throw new Error("Not a best score");
      }

      // A best saved while this was on its way is the newer one (OFFLINE PLAY reads it again).
      return Math.max(client.getQueryData<number>(queryKey) ?? 0, body.best);
    },
    // Read once: the app raises it itself when it saves a new best, so an
    // older read never replaces a best just saved. Signing out clears it, and
    // one OFFLINE PLAY restored is read again (`savedProgress`).
    staleTime: Infinity,
  });

/** Saves a score as the best of `player`, the account that made it, which the server keeps only when it is higher, and shows it. */
export async function saveBest(
  queryClient: QueryClient,
  { packId, minigameId }: { packId: string; minigameId: string },
  score: number,
  player: string | undefined,
) {
  await saveAs(player, bestAddress(packId, minigameId), {
    method: "PUT",
    body: JSON.stringify({ score }),
  });

  // Another account can have signed in while it was on its way.
  if (readerOf(queryClient) === player) {
    queryClient.setQueryData(bestQuery(packId, minigameId).queryKey, (best) =>
      Math.max(best ?? 0, score),
    );
  }
}
