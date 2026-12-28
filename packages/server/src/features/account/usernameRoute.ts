import type { UsernameFailure } from "@fluency-arcade/core/features/account/usernameFailure";

import { bodyField } from "./bodyField.ts";

/**
 * The username route's POST, for the mobile app, which can't call the web's
 * server action: changes the signed-in account's username to `{ username }`,
 * checked against every rule, and answers `{ failure }`, null once saved,
 * else why not (the action's answers). The session and the change are passed
 * in so it can be tested without a database (`src/routes/` passes the real
 * ones). 401 for a guest, 400 for a body that isn't JSON. The session cookie
 * is SameSite=Lax, so another site's page can't send it with a POST; the app
 * sends it by hand.
 */
export function usernamePost(deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  changeUsername: (
    userId: string,
    input: unknown,
  ) => Promise<UsernameFailure | null>;
}) {
  return async function POST(request: Request) {
    const userId = await deps.currentUserId(request);

    if (!userId) {
      return new Response(null, { status: 401 });
    }

    const username = await bodyField(request, "username");

    if (!username) {
      return new Response(null, { status: 400 });
    }

    return Response.json({
      failure: await deps.changeUsername(userId, username.value),
    });
  };
}
