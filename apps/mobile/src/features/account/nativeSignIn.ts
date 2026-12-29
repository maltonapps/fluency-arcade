import { playedAsHeaders } from "@fluency-arcade/core/lib/playedAsHeader";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";

import { envText } from "@/lib/envText";

import { authClient } from "./authClient";
import { type LinkFailure, linkFailureOf } from "./linkFailure";
import type { NativeProvider } from "./signInButtons";

/**
 * Google's iOS client id, empty until one is set up; without it, Google on
 * iPhone stays the browser sheet (`signInButtons`).
 */
export const GOOGLE_IOS_CLIENT_ID = envText(
  process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  "",
);

// Client ids are public; Google issues the app's ID tokens for the web
// client, which the server already checks them against (ADR 0006).
GoogleSignin.configure({
  webClientId: envText(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID, ""),
  iosClientId: GOOGLE_IOS_CLIENT_ID,
});

/** A provider's ID token from its native sheet, which Better Auth signs in or links with. */
type IdToken = {
  token: string;
  nonce?: string;
  user?: { name: { firstName?: string; lastName?: string } };
};

/**
 * Apple's native sheet, with the name and email scopes and a nonce Apple puts
 * in the identity token hashed (SHA-256), which the server checks against the
 * raw one. Null when the player closed the sheet; throws when it failed.
 */
async function appleIdToken(): Promise<IdToken | null> {
  const nonce = Crypto.randomUUID();
  const hashed = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    nonce,
  );

  let credential: AppleAuthentication.AppleAuthenticationCredential;

  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashed,
    });
  } catch (e) {
    if (
      e instanceof Error &&
      "code" in e &&
      e.code === "ERR_REQUEST_CANCELED"
    ) {
      return null;
    }

    throw e;
  }

  if (credential.identityToken == null) {
    throw new Error("Apple gave no identity token");
  }

  // Apple gives the name only here, at the first sign-in, never in the token.
  const { givenName, familyName } = credential.fullName ?? {};

  return {
    token: credential.identityToken,
    nonce,
    user: {
      name: {
        firstName: givenName ?? undefined,
        lastName: familyName ?? undefined,
      },
    },
  };
}

/**
 * Google's native account picker. Null when the player closed it; throws
 * when it failed.
 */
async function googleIdToken(): Promise<IdToken | null> {
  await GoogleSignin.hasPlayServices();

  const response = await GoogleSignin.signIn();

  if (response.type === "cancelled") {
    return null;
  }

  // The app keeps its own session, never Google's: forgetting the account
  // now makes the next sign-in open the picker again, even after this one
  // fails or the session ends without SIGN OUT.
  await signOutOfGoogle();

  if (response.data.idToken == null) {
    throw new Error("Google gave no ID token");
  }

  return { token: response.data.idToken };
}

/** The provider's native sheet; null when the player closed it, and throws when it failed. */
const nativeIdToken = (provider: NativeProvider) =>
  provider === "apple" ? appleIdToken() : googleIdToken();

/**
 * Signs in through the provider's native sheet. Resolves true when sign-in
 * failed; closing the sheet is no error.
 */
export async function signInNatively(
  provider: NativeProvider,
): Promise<boolean> {
  const idToken = await nativeIdToken(provider);

  if (!idToken) {
    return false;
  }

  const { error } = await authClient.signIn.social({ provider, idToken });

  return error != null;
}

/**
 * Links the provider to `account` through its native sheet
 * (the account page's LINK). Null once linked or when the player closed the
 * sheet, else why it wasn't; throws when the sheet failed.
 */
export async function linkNatively(
  account: string,
  provider: NativeProvider,
): Promise<LinkFailure | null> {
  const idToken = await nativeIdToken(provider);

  if (!idToken) {
    return null;
  }

  // Apple's name is for a new account only; linking keeps the account's own.
  const { error } = await authClient.linkSocial(
    { provider, idToken: { token: idToken.token, nonce: idToken.nonce } },
    { headers: playedAsHeaders(account) },
  );

  return error ? linkFailureOf(error.code) : null;
}

/**
 * Forgets the Google account the picker chose, so the next sign-in opens the
 * picker again instead of signing straight back in to it.
 */
async function signOutOfGoogle() {
  try {
    await GoogleSignin.signOut();
  } catch {
    // Nothing to forget; at worst the next sign-in skips the picker.
  }
}
