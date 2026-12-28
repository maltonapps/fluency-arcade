import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";

import { onReaderChange, readAs, readerOf } from "./accountReads";

/**
 * Keeps the app's reads the signed-in account's own (`readAs`). Gives
 * whether the screens can be drawn: not in the moment one account's session
 * has taken another's place, until what the first one read is gone.
 */
export function useAccountReads(accountId: string | undefined): boolean {
  const queryClient = useQueryClient();
  const reader = useSyncExternalStore(onReaderChange, () =>
    readerOf(queryClient),
  );

  useEffect(() => {
    // After the first account's screens are gone, a game left part way sent as theirs.
    readAs(queryClient, accountId);
  }, [queryClient, accountId]);

  return (
    reader === undefined || accountId === undefined || reader === accountId
  );
}
