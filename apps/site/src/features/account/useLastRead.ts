import { useState } from "react";

import { isLost, type Lost } from "./lostConnection";

/** The page's data as last read: a RETRY that finds no connection (`orLost`) leaves everything the page shows as it was. */
export function useLastRead<T extends object>(page: T | Lost): T {
  const [last, setLast] = useState(page);

  if (!isLost(page) && page !== last) {
    setLast(page);
  }

  const shown = isLost(page) ? last : page;

  if (isLost(shown)) {
    // Every page is first read with its document, so there is always one to keep.
    throw new Error("The page was never read");
  }

  return shown;
}
