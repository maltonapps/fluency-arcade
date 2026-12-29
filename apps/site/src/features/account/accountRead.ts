import { linkedMethods } from "@fluency-arcade/core/features/account/providers";
import { isRecord } from "@fluency-arcade/core/lib/jsonGuards";

import type { AccountDetails } from "@fluency-arcade/web-ui/features/account/accountSite.ts";

import type { AccountRead } from "./accountApi.ts";

/** The session read past the copy its cookies keep for five minutes, which would show an old username. */
const FRESH_SESSION =
  "/api/auth/get-session?disableRefresh=true&disableCookieCache=true";

/** Better Auth's list of the sign-in methods linked to the account. */
const METHODS_ADDRESS = "/api/auth/list-accounts";

function userFromJson(json: unknown): Omit<AccountDetails, "methods"> | null {
  if (!isRecord(json) || !isRecord(json.user)) {
    return null;
  }

  const { id, name, username, email } = json.user;

  if (
    typeof id !== "string" ||
    typeof name !== "string" ||
    typeof email !== "string"
  ) {
    return null;
  }

  // An account made before usernames has none until today's site or the game gives it one.
  return {
    id,
    email,
    username: typeof username === "string" ? username : name,
  };
}

const methodsFromJson = (json: unknown) =>
  Array.isArray(json)
    ? linkedMethods(
        json.flatMap((row: unknown) =>
          isRecord(row) && typeof row.providerId === "string"
            ? [row.providerId]
            : [],
        ),
      )
    : null;

/** The account page's account: of the player `read` reads as, as it is now. */
export async function readAccount(read: AccountRead): Promise<AccountDetails> {
  const [user, methods] = await Promise.all([
    read(FRESH_SESSION, userFromJson),
    read(METHODS_ADDRESS, methodsFromJson),
  ]);

  return { ...user, methods };
}
