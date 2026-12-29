import { useEffect, useState } from "react";

/** How long a page stays empty for a server that doesn't answer; then it is the signed-out player's, until it does. */
const WAIT_MS = 5000;

/**
 * Whether the screens can be drawn: in a browser not until it is `known` if
 * the player is signed in, as its splash screen does nothing, and a
 * signed-in player would see SIGN IN and lose the address they opened. True
 * from then on: a later read while signed out has no answer for a moment too.
 */
export function useSessionWait(known: boolean): boolean {
  const [over, setOver] = useState(false);

  if (known && !over) {
    setOver(true);
  }

  useEffect(() => {
    if (over) {
      return;
    }

    const limit = setTimeout(() => setOver(true), WAIT_MS);

    return () => clearTimeout(limit);
  }, [over]);

  return known || over;
}
