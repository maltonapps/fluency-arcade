import {
  type ProviderId,
  PROVIDERS,
  shownProviders,
} from "@fluency-arcade/core/features/account/providers";

const ENV_PREFIX: Record<ProviderId, string> = {
  google: "GOOGLE",
  // A Services ID, and a client secret JWT signed with the Apple key, which
  // Apple caps at 6 months (README: Accounts, ADR 0006).
  apple: "APPLE",
};

/**
 * The mobile app's bundle id (`ios.bundleIdentifier` in `apps/mobile/app.json`),
 * the audience of the identity tokens Apple's native sheet on iPhone issues.
 */
const APP_BUNDLE_IDENTIFIER = "com.fluencyarcade.app";

/** Providers whose client id and secret are set; the rest are left out. */
export function socialProviders() {
  const out: Partial<
    Record<
      ProviderId,
      { clientId: string; clientSecret: string; appBundleIdentifier?: string }
    >
  > = {};

  for (const id of PROVIDERS) {
    const clientId = process.env[`${ENV_PREFIX[id]}_CLIENT_ID`];
    const clientSecret = process.env[`${ENV_PREFIX[id]}_CLIENT_SECRET`];

    if (clientId && clientSecret) {
      out[id] =
        id === "apple"
          ? {
              clientId,
              clientSecret,
              appBundleIdentifier: APP_BUNDLE_IDENTIFIER,
            }
          : { clientId, clientSecret };
    }
  }

  return out;
}

/** The providers the sign-in panel and the account page show (`shownProviders`). */
export function readShownProviders(): ProviderId[] {
  const setUp = socialProviders();

  return shownProviders(PROVIDERS.filter((id) => setUp[id] != null));
}
