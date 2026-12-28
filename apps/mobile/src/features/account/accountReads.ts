import type { QueryClient } from "@tanstack/react-query";

/** The account each client's reads are of; none while signed out. */
const readers = new WeakMap<QueryClient, string>();

const listeners = new Set<() => void>();

/** Calls `onChange` whenever a client starts to read for another account. */
export function onReaderChange(onChange: () => void) {
  listeners.add(onChange);

  return () => {
    listeners.delete(onChange);
  };
}

/** The account `client` reads for, undefined while signed out. */
export const readerOf = (client: QueryClient) => readers.get(client);

/**
 * From now on `client` reads for `accountId`. What it read for an account
 * before that is dropped, so the next one is never shown it, nor has it
 * saved as its own: however the session ended, and with no signed-out step
 * when a browser's session is changed from another page. Not `clear()`,
 * which would also drop a daily reminder change still waiting to run.
 */
export function readAs(client: QueryClient, accountId: string | undefined) {
  const before = readers.get(client);

  if (before !== undefined && before !== accountId) {
    client.removeQueries();
  }

  if (accountId === undefined) {
    readers.delete(client);
  } else {
    readers.set(client, accountId);
  }

  for (const listener of listeners) {
    listener();
  }
}
