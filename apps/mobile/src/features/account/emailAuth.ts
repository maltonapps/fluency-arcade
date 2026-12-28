import {
  afterEmailRequest,
  EMAIL_ACCOUNT_NAME,
  type EmailPanel,
  RESET_PATH,
} from "@fluency-arcade/core/features/account/emailPanel";

import { SITE_URL } from "@/config/addresses";

import { authClient } from "./authClient";
import { confirmedAddress } from "./returnAddress";

/** The modes the app's sign-in screen has; CHOOSE A NEW PASSWORD is the website's. */
export type AppEmailMode = "signIn" | "signUp" | "forgot";

// CHOOSE A NEW PASSWORD is the website's page, so its full address: the Expo
// plugin would turn a path into a link back into the app.
const RESET_URL = `${SITE_URL}${RESET_PATH}`;

/** Better Auth's call for the form in `mode`; its error comes back in `error`, not thrown. */
function send(mode: AppEmailMode, email: string, password: string) {
  switch (mode) {
    case "signIn":
      // No callbackURL: with one, Better Auth answers with a redirect, which
      // the Expo plugin opens in a browser sheet. A confirm link sent again
      // goes to the website's root, the hub.
      return authClient.signIn.email({ email, password });
    case "signUp":
      return authClient.signUp.email({
        email,
        password,
        name: EMAIL_ACCOUNT_NAME,
        callbackURL: confirmedAddress(),
      });
    case "forgot":
      return authClient.requestPasswordReset({ email, redirectTo: RESET_URL });
  }
}

/**
 * Sends the email form in `mode` and returns the screen's next state. Once
 * signed in, the Expo plugin keeps the session and the protected routes open
 * the first screen.
 */
export async function emailRequest(
  mode: AppEmailMode,
  email: string,
  password: string,
): Promise<EmailPanel> {
  try {
    const { error } = await send(mode, email.trim(), password);

    return afterEmailRequest(mode, error ? (error.code ?? undefined) : null);
  } catch {
    // Offline, or the server can't be reached: the screen says it didn't work.
    return afterEmailRequest(mode, undefined);
  }
}
