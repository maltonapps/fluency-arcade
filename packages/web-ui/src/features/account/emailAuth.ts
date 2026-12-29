import {
  afterEmailRequest,
  EMAIL_ACCOUNT_NAME,
  type EmailMode,
  type EmailPanel,
} from "@fluency-arcade/core/features/account/emailPanel";

import type { SignInReturns } from "./accountSite.ts";
import { authClient } from "./authClient.ts";

/** A field of the email form, "" when missing. */
export function field(form: FormData, name: string): string {
  const value = form.get(name);

  return typeof value === "string" ? value : "";
}

/** Better Auth's call for the form in `mode`; its error comes back in `error`, not thrown. */
function send(
  mode: EmailMode,
  form: FormData,
  token: string | null,
  returns: SignInReturns,
) {
  const email = field(form, "email");
  const password = field(form, "password");

  switch (mode) {
    case "signIn":
      // With a callbackURL Better Auth's client loads that page once signed in.
      return authClient.signIn.email({
        email,
        password,
        callbackURL: returns.signedIn,
      });
    case "signUp":
      return authClient.signUp.email({
        email,
        password,
        name: EMAIL_ACCOUNT_NAME,
        callbackURL: returns.confirmed,
      });
    case "forgot":
      return authClient.requestPasswordReset({
        email,
        redirectTo: returns.reset,
      });
    case "reset":
      return authClient.resetPassword({
        newPassword: password,
        token: token ?? "",
      });
  }
}

/**
 * Sends the email form in `mode` (`token` is the reset link's) and returns
 * the panel's next state; `{ mode: "signIn", notice: null }` means signed in.
 */
export async function emailRequest(
  mode: EmailMode,
  form: FormData,
  token: string | null,
  returns: SignInReturns,
): Promise<EmailPanel> {
  try {
    const { error } = await send(mode, form, token, returns);

    return afterEmailRequest(mode, error ? (error.code ?? undefined) : null);
  } catch (error) {
    // Offline, or the server can't be reached: the panel says it didn't work.
    console.error(error);

    return afterEmailRequest(mode, undefined);
  }
}
