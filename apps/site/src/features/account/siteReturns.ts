import { RESET_PATH } from "@fluency-arcade/core/features/account/emailPanel";

import type { SignInReturns } from "@fluency-arcade/web-ui/features/account/accountSite.ts";
import { signInReturn } from "@fluency-arcade/web-ui/features/account/signInReturn.ts";

/**
 * Where signing in comes back to: the page the visitor is on (`here`), or
 * `landing` from a page that is only there to sign in. Full addresses, as the
 * sign-in callback can be on another of our addresses, where a path would
 * stay; the server refuses any that isn't ours.
 */
export function siteReturns(
  here: URL,
  landing?: string,
): Required<SignInReturns> {
  const page = `${here.origin}${landing ?? signInReturn(here)}`;

  return {
    provider: page,
    refused: page,
    confirmed: page,
    signedIn: page,
    reset: `${here.origin}${RESET_PATH}`,
  };
}
