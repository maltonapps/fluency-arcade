import { expoClient, getSetCookie } from "@better-auth/expo/client";
import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";

import { API_URL } from "@/config/addresses";
import { envText } from "@/lib/envText";

import { ACCOUNT_FIELDS } from "./accountFields";

/** The app's deep link scheme (`scheme` in `app.json`); the server trusts it. */
const SCHEME = "fluencyarcade";

// Dev only: signs the app in as the dev database's Demo Player, with the
// session cookie `pnpm db:demo-account` prints (README: Mobile app).
const devSession = envText(process.env.EXPO_PUBLIC_DEV_SESSION, "");

if (__DEV__ && devSession !== "") {
  SecureStore.setItem(
    `${SCHEME}_cookie`,
    getSetCookie(`better-auth.session_token=${devSession}; Max-Age=604800`),
  );
}

/**
 * Better Auth in the app, through its Expo plugin (ADR 0006): sign-in opens
 * the provider's page in the system browser sheet and comes back to the app,
 * and the session's cookie is kept in the device's secure store, so it
 * survives closing the app.
 */
export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [
    expoClient({ scheme: SCHEME, storagePrefix: SCHEME, storage: SecureStore }),
    inferAdditionalFields(ACCOUNT_FIELDS),
  ],
});
