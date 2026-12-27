import type {
  QueryClient,
  QueryFunctionContext,
  QueryKey,
  UseQueryResult,
} from "@tanstack/react-query";

/** How long a game waits for the server before it goes on without the answer (#1425). */
const FIRST_TRY_MS = 5000;
/** How long the read's retries may take, which hold nothing up: a slow connection still gets its answer. */
const RETRY_MS = 30_000;

/** The time limit on a request a game waits for: `fetch`'s `signal`, for this try of the query. */
export const readSignal = ({
  client,
  queryKey,
}: Pick<QueryFunctionContext, "client" | "queryKey">) =>
  AbortSignal.timeout(
    client.getQueryState(queryKey)?.fetchFailureCount ? RETRY_MS : FIRST_TRY_MS,
  );

/** Whether a game still waits for its read: until it answers, or its first try fails or runs out of time. */
export const awaitingRead = ({
  isPending,
  failureCount,
}: Pick<UseQueryResult, "isPending" | "failureCount">) =>
  isPending && failureCount === 0;

/**
 * Starts a read of this screen's own, with its own time limit and failures:
 * the query is shared, so another screen's read may already be failing, and
 * mounting only joins it (#1425). `refetch` alone restarts a read only once
 * the query has data. The new read has its retries, so the other screens
 * still get their answer after this one is left.
 */
export async function readAfresh(
  client: QueryClient,
  queryKey: QueryKey,
  refetch: () => unknown,
) {
  await client.cancelQueries({ queryKey, exact: true });
  void refetch();
}
