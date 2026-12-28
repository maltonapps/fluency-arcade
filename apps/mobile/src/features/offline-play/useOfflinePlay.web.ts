import { useQueryClient } from "@tanstack/react-query";

/** Drops everything read for the account as it signs out or is deleted; the browser keeps none of it on the device. */
export function useDropReads() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.removeQueries();

    return Promise.resolve();
  };
}
