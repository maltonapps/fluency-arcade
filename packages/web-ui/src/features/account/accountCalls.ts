import {
  type FreshSessionFailure,
  freshSessionFailureOf,
} from "@fluency-arcade/core/features/account/freshSession";
import type { ProviderId } from "@fluency-arcade/core/features/account/providers";

import type { SignInReturns } from "./accountSite.ts";
import { authClient } from "./authClient.ts";

/** Leaves for the provider's page; false when it couldn't. */
export async function signInWith(
  provider: ProviderId,
  returns: SignInReturns,
): Promise<boolean> {
  const { error } = await authClient.signIn.social({
    provider,
    callbackURL: returns.provider,
    errorCallbackURL: returns.refused,
  });

  return !error;
}

/** Signs out: false if it didn't work, and the player is still signed in. */
export async function signOut(): Promise<boolean> {
  try {
    // Better Auth reports a refused sign-out in `error`, not by throwing.
    const { error } = await authClient.signOut();

    if (error) {
      console.error(error);
    }

    return !error;
  } catch (error) {
    // Network failure: still signed in; the menu says so.
    console.error(error);

    return false;
  }
}

/** Whether the account a page shows is still the one signed in: another tab may have changed it. Asks the server, past the copy of the session its cookies keep. */
export async function isSignedInAs(id: string): Promise<boolean> {
  const { data } = await authClient.getSession({
    query: { disableCookieCache: true },
  });

  return data?.user.id === id;
}

/** Deletes the account `id`, the one signed in, and all it keeps, which signs it out: null once gone, else why not. */
export async function deleteAccount(
  id: string,
): Promise<FreshSessionFailure | null> {
  // Never another account than the one the player was shown.
  if (!(await isSignedInAs(id))) {
    return "failed";
  }

  const { error } = await authClient.deleteUser();

  return error ? freshSessionFailureOf(error.code) : null;
}
