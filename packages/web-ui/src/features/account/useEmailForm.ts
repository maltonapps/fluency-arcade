import {
  type EmailPanel,
  isEmailMode,
  keptPassword,
} from "@fluency-arcade/core/features/account/emailPanel";
import { useActionState } from "react";

import type { SignInReturns } from "./accountSite.ts";
import { emailRequest, field } from "./emailAuth.ts";
import type { ResetReturn } from "./resetReturn.ts";

/**
 * The email form's state and what refills its fields (React resets a form
 * after its action): the email last sent, and the password only across a
 * switch between SIGN IN and CREATE ACCOUNT (#1339), "" after any request.
 */
export type EmailFormState = {
  panel: EmailPanel;
  email: string;
  password: string;
};

/**
 * The sign-in panel's email form action: SIGN IN, CREATE ACCOUNT, FORGOT
 * PASSWORD? or, from the reset link, CHOOSE A NEW PASSWORD. A link between
 * those states submits the form with the state it opens in `switchTo`;
 * any other submit sends the request. Signing in calls `onSignedIn`; every
 * other answer shows its line.
 */
export function useEmailForm(
  reset: ResetReturn | null,
  returns: () => SignInReturns,
  onSignedIn: () => Promise<void>,
) {
  return useActionState(
    async (prev: EmailFormState, form: FormData): Promise<EmailFormState> => {
      // CHOOSE A NEW PASSWORD has no email field: keep the one before.
      const email = field(form, "email") || prev.email;
      const switchTo = form.get("switchTo");

      const { mode } = prev.panel;

      if (isEmailMode(switchTo)) {
        return {
          panel: { mode: switchTo, notice: null },
          email,
          password: keptPassword(mode, switchTo, field(form, "password")),
        };
      }

      const panel = await emailRequest(
        mode,
        form,
        reset?.token ?? null,
        returns(),
      );

      if (mode === "signIn" && panel.notice === null) {
        await onSignedIn();
      }

      return { panel, email, password: "" };
    },
    {
      panel: reset?.panel ?? { mode: "signIn", notice: null },
      email: "",
      password: "",
    },
  );
}
