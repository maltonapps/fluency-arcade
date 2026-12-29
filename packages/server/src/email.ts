import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { DEFAULT_INTERFACE_LANG } from "@fluency-arcade/core/i18n/interfaceLangs";
import { Resend } from "resend";

import { isProductionSite, siteUrl } from "./config/deployment.ts";
import { type EmailKind, emailText } from "./emailText.ts";

/** The address the emails come from; its domain is set up on Resend (README: Accounts). */
const FROM = `${GAME_NAME} <hello@fluencyarcade.com>`;

/**
 * Whether this deployment may email `address`, or log a link meant for it.
 * The live site may email everyone. Anyone can type a player's address into a
 * copy, so it reaches only those on `EMAIL_ALLOW_LIST` (separated by commas),
 * and nobody without one. Where neither a key nor a list is set, nothing is sent
 * and every link is logged.
 */
function mayReach(address: string) {
  const { EMAIL_ALLOW_LIST: list, RESEND_API_KEY: key } = process.env;

  if (isProductionSite() || (list === undefined && !key)) {
    return true;
  }

  const allowed = (list ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  return allowed.includes(address.toLowerCase());
}

/**
 * Sends one short, plain email with one link, through Resend. With no
 * `RESEND_API_KEY` (local, CI, demos, previews) it logs the link instead,
 * so tests and demos never send real email. The live site without a key
 * throws instead, naming neither the link nor the address.
 * Better Auth logs what it throws and answers the player as if it was sent,
 * so only our error reports tell.
 */
async function sendEmail(kind: EmailKind, to: string, link: string) {
  const key = process.env.RESEND_API_KEY;

  if (!mayReach(to)) {
    console.warn(
      `Email not sent: the address of this ${kind} email isn't on EMAIL_ALLOW_LIST.`,
    );

    return;
  }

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
