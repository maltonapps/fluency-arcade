import {
  ANOTHER_ACCOUNT,
  PLAYED_AS_HEADER,
} from "@fluency-arcade/core/lib/playedAsHeader";

/** No cache may keep an answer about an account. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The account a finished game may be saved to: the session's, and only when
 * the browser says the game was played as it. Another account can sign in
 * from another tab while a game is played or waits for TRY AGAIN. `played`
 * comes from the browser, so it is only ever compared, never written to.
 */
export const playedAs = (
  sessionUserId: string | null,
  played: unknown,
): string | null => (sessionUserId === played ? sessionUserId : null);

/**
 * Whether a request names the account it was made as (`PLAYED_AS_HEADER`)
 * and that isn't `userId`, the one signed in. An installed app from before
 * the header names none.
 */
export function madeAsAnother(userId: string, headers: Headers): boolean {
  const played = headers.get(PLAYED_AS_HEADER);

  return played !== null && !playedAs(userId, played);
}

/** What a request made as another account is answered, with `ANOTHER_ACCOUNT`. */
export const ANOTHER_ACCOUNT_BODY = { reason: "another-account" };

/**
 * The account an API route's save goes to, or its refusal: 401 for a guest,
 * and 412 with the reason for a save made as another account
 * (`madeAsAnother`).
 */
export async function saverOf(
  currentUserId: (request: Request) => Promise<string | null>,
  request: Request,
): Promise<string | Response> {
  const userId = await currentUserId(request);

  if (!userId) {
    return new Response(null, { status: 401, headers: PRIVATE });
  }

  if (madeAsAnother(userId, request.headers)) {
    return Response.json(ANOTHER_ACCOUNT_BODY, {
      status: ANOTHER_ACCOUNT,
      headers: PRIVATE,
    });
  }

  return userId;
}
