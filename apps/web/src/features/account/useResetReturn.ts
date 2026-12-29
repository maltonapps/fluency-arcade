import { useSyncExternalStore } from "react";

import {
  parseResetReturn,
  RESET_PARAMS,
  type ResetReturn,
} from "@fluency-arcade/web-ui/features/account/resetReturn.ts";

let readSearch: string | undefined;
let read: ResetReturn | null = null;

/** The reset link's return in the address bar, the same object while the address is unchanged. */
function readResetReturn(): ResetReturn | null {
  const { search } = window.location;

  if (search !== readSearch) {
    readSearch = search;
    read = parseResetReturn(search);
  }

  return read;
}

/** Only `forgetResetReturn` changes the address, and it closes the panel too. */
const noSubscribe = () => () => {};
const noReturn = () => null;

/**
 * The reset link's return, which opens the hub's sign-in panel. The server
 * has no address bar, so the hub renders as usual and the panel opens once
 * hydrated (ADR 0018).
 */
export function useResetReturn(): ResetReturn | null {
  return useSyncExternalStore(noSubscribe, readResetReturn, noReturn);
}

/** Take the reset link's return out of the address bar once the panel closes, so it doesn't open again. */
export function forgetResetReturn() {
  const url = new URL(window.location.href);

  if (!url.searchParams.has("reset")) {
    return;
  }

  for (const key of RESET_PARAMS) {
    url.searchParams.delete(key);
  }

  window.history.replaceState(window.history.state, "", url);
}
