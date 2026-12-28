import {
  type QueryKey,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from "@tanstack/react-query";
import { useEffect, useEffectEvent, useState } from "react";

import { readAfresh } from "./readLimit";

/**
 * What a screen waits for as it opens, read on arrival: an answer kept from
 * before may be out of date (played on the web since). `failed` once its own
 * read fails, takes too long (`readSignal`) or is paused with no connection,
 * before there is an answer;
 * the screen then goes back to the hub, which goes on trying.
 */
export function useArrivalRead<T, K extends QueryKey>(
  query: UseQueryOptions<T, Error, T, K> & { queryKey: K },
): { data: T | undefined; failed: boolean } {
  const queryClient = useQueryClient();
  const { data, failureCount, isPaused, isFetchedAfterMount, refetch } =
    useQuery({
      ...query,
      // It asks for itself, below.
      refetchOnMount: false,
    });
  // Until then the failures are another screen's: the hub's read may be failing.
  const [asked, setAsked] = useState(false);
  const readNow = useEffectEvent(() =>
    readAfresh(queryClient, query.queryKey, refetch),
  );

  useEffect(() => {
    const ask = async () => {
      await readNow();
      setAsked(true);
    };

    void ask();
  }, []);

  const read = isFetchedAfterMount ? data : undefined;

  return {
    data: read,
    failed: read === undefined && asked && (failureCount > 0 || isPaused),
  };
}
