import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { DEFAULT_INTERFACE_LANG } from "@fluency-arcade/core/i18n/interfaceLangs";
import { Resend } from "resend";

import { isProductionSite, siteUrl } from "./config/deployment.ts";
import { type EmailKind, emailText } from "./emailText.ts";

/** The address the emails come from; its domain is set up on Resend (README: Accounts). */
const FROM = `${GAME_NAME} <hello@fluencyarcade.com>`;

/**
 * Sends one short, plain email with one link, through Resend. With no
 * `RESEND_API_KEY` (local, CI, demos, previews) it logs the link instead,
 * so tests and demos never send real email. The production deployment
 * without a key throws instead, naming neither the link nor the address:
 * on today's site the player sees it didn't work rather than waiting for an
 * email. The API sends after it has answered (ADR 0046), so there it is
 * only reported.
 */
async function sendEmail(kind: EmailKind, to: string, link: string) {
  const key = process.env.RESEND_API_KEY;

  if (!key && isProductionSite()) {
    throw new Error(`RESEND_API_KEY isn't set, so no ${kind} email was sent.`);
  }

  if (!key) {
    console.warn(
      `Email not sent (no RESEND_API_KEY): ${kind} for ${to}: ${link}`,
    );

    return;
  }

  const { error } = await new Resend(key).emails.send({
    from: FROM,
    to,
    ...(await emailText(DEFAULT_INTERFACE_LANG, kind, link)),
  });

  if (error) {
    // The code reaches our error reports, the text only the server's own log: it may repeat the email (ADR 0020).
    throw Object.assign(
      new Error(`Resend refused the ${kind} email: ${error.message}`),
      { code: error.name },
    );
  }
}

/** The confirm-your-email link, sent at sign-up and again on signing in before confirming. */
export const sendConfirmEmail = ({
  user,
  url,
}: {
  user: { email: string };
  url: string;
}) => sendEmail("confirm", user.email, url);

/** FORGOT PASSWORD?'s link, which opens the hub's CHOOSE A NEW PASSWORD. */
export const sendResetEmail = ({
  user,
  url,
}: {
  user: { email: string };
  url: string;
}) => sendEmail("reset", user.email, url);

/** Told to an email's owner when someone tries to make a second account with it; links to the site. */
export const sendExistingEmail = ({ user }: { user: { email: string } }) =>
  sendEmail("existing", user.email, siteUrl().href);
