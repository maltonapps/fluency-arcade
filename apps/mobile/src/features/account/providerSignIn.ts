import type { ProviderId } from "@fluency-arcade/core/features/account/providers";
import { Platform } from "react-native";

import { authClient } from "./authClient";
import type { LinkFailure } from "./linkFailure";
import {
  GOOGLE_IOS_CLIENT_ID,
  linkNatively,
  signInNatively,
} from "./nativeSignIn";
import { nativeProviders, signInButtons } from "./signInButtons";

const OS = Platform.OS === "ios" ? "ios" : "android";
const HAS_IOS_GOOGLE = GOOGLE_IOS_CLIENT_ID !== "";
const NATIVE = nativeProviders(OS, HAS_IOS_GOOGLE);

/** The sign-in screen's provider buttons, in order. */
export const SIGN_IN_BUTTONS = signInButtons(OS, HAS_IOS_GOOGLE);

/** The providers this device links on the account page: those with a native sheet. */
export const LINKABLE: readonly ProviderId[] = NATIVE;

/** Whether this page was opened by a sign-in the provider refused: never on a phone, where its page is a sheet. */
export const cameBackRefused = () => false;

/** The provider whose LINK was refused on its own page: none on a phone. */
export const refusedLink = (): ProviderId | null => null;

/**
 * Signs in with a provider: through its native sheet, or on its page in the
 * system browser sheet. Resolves true when it failed; closing the sheet is
 * no error.
 */
export async function signInWith(provider: ProviderId): Promise<boolean> {
  if (NATIVE.includes(provider)) {
    return signInNatively(provider);
  }

  const { error } = await authClient.signIn.social({
    provider,
    callbackURL: "/",
  });

  return error != null;
}

/** Links a provider to `account`; null once linked or when the player closed the sheet, else why it wasn't. */
export const linkWith = (
  account: string,
  provider: ProviderId,
): Promise<LinkFailure | null> => linkNatively(account, provider);
