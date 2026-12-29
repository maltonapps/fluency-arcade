import {
  type FreshSessionFailure,
  freshSessionFailureOf,
} from "@fluency-arcade/core/features/account/freshSession";
import type { ProviderId } from "@fluency-arcade/core/features/account/providers";
import { playedAsHeaders } from "@fluency-arcade/core/lib/playedAsHeader";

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

/** Deletes the account `id`, and all it keeps, which signs it out: null once gone, else why not. The server refuses when another one is signed in. */
export async function deleteAccount(
  id: string,
): Promise<FreshSessionFailure | null> {
  const { error } = await authClient.deleteUser(
    {},
    { headers: playedAsHeaders(id) },
  );

  return error ? freshSessionFailureOf(error.code) : null;
}
