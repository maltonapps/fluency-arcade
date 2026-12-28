import { channel, subscribe } from "node:diagnostics_channel";

/** Names the account in the error reports of the request being answered; null for a guest. */
type NameAccount = (userId: string | null) => void;

/**
 * Node's own way for a server to tell whoever listens, found by name: Next.js
 * bundles the start-up file and each route apart, so a variable set in one
 * copy of this module isn't set in the others.
 */
const CHANNEL = "fluency-arcade:account";
const account = channel(CHANNEL);

/** Called once as an app's server starts, with its own Sentry package's way to name an account. */
export function setUpErrorReports(name: NameAccount) {
  subscribe(CHANNEL, (userId) => {
    name(typeof userId === "string" ? userId : null);
  });
}

/** The request's error reports carry this account's id and nothing else about the player (ADR 0020). */
export const nameInErrorReports: NameAccount = (userId) => {
  account.publish(userId);
};
