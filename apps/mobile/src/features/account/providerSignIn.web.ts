import {
  type ProviderId,
  PROVIDERS,
} from "@fluency-arcade/core/features/account/providers";
import { playedAsHeaders } from "@fluency-arcade/core/lib/playedAsHeader";

import { authClient } from "./authClient";
import { type LinkFailure, linkFailureOf } from "./linkFailure";
import { addressOf, confirmedAddress } from "./returnAddress.web";

/** The sign-in screen's provider buttons, in order: a browser has no native sheets. */
export const SIGN_IN_BUTTONS = PROVIDERS.map((provider) => ({
  provider,
  native: false,
}));

/** Every provider links on its own page. */
export const LINKABLE: readonly ProviderId[] = PROVIDERS;

/** The address's parameters. Better Auth adds `error` to the page a refused sign-in or link comes back to. */
const params = () => new URLSearchParams(window.location.search);

/** Whether this page was opened by a sign-in the provider refused. */
export const cameBackRefused = () => params().has("error");

/** The provider whose LINK was refused on its own page, or null. */
export function refusedLink(): ProviderId | null {
  const link = params().get("link");

  return params().has("error")
    ? (PROVIDERS.find((provider) => provider === link) ?? null)
    : null;
}

/** Leaves for the provider's page, which comes back signed in, or here when it refuses. Resolves true when it couldn't. */
export async function signInWith(provider: ProviderId): Promise<boolean> {
  const { error } = await authClient.signIn.social({
    provider,
    callbackURL: confirmedAddress(),
    errorCallbackURL: addressOf("/sign-in"),
  });

  return error != null;
}

/** Leaves for the provider's page to link it to `account`, and comes back to the account page. Null as it leaves, else why it couldn't. */
export async function linkWith(
  account: string,
  provider: ProviderId,
): Promise<LinkFailure | null> {
  const { error } = await authClient.linkSocial(
    {
      provider,
      callbackURL: addressOf("/account"),
      errorCallbackURL: addressOf(`/account?link=${provider}`),
    },
    { headers: playedAsHeaders(account) },
  );

  return error ? linkFailureOf(error.code) : null;
}
