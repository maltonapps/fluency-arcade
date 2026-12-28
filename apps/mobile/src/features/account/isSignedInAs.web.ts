import { authClient } from "./authClient";

/** Whether the session a save would go with is still `accountId`'s: another page can have changed the browser's cookie. Asks the server, past the copy of the session its cookies keep. */
export async function isSignedInAs(accountId: string | undefined) {
  const { data } = await authClient.getSession({
    query: { disableCookieCache: true },
  });

  return data?.user.id === accountId;
}
