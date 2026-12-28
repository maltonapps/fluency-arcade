/** Names the account in the error reports of the request being answered; null for a guest. */
type NameAccount = (userId: string | null) => void;

let nameAccount: NameAccount = () => undefined;

/** Called once as an app's server starts, with its own Sentry package's way to name an account. */
export function setUpErrorReports(name: NameAccount) {
  nameAccount = name;
}

/** The request's error reports carry this account's id and nothing else about the player (ADR 0020). */
export const nameInErrorReports: NameAccount = (userId) => {
  nameAccount(userId);
};
