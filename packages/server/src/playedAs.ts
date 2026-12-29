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
 * The account an API route's save goes to, or its refusal: 401 for a guest,
 * and 412 with the reason when the app names the account the save was made as
 * (`PLAYED_AS_HEADER`) and `playedAs` says it isn't the one signed in. An
 * installed app from before the header names none, and saves to the session's.
 */
export async function saverOf(
  currentUserId: (request: Request) => Promise<string | null>,
  request: Request,
): Promise<string | Response> {
  const userId = await currentUserId(request);

  if (!userId) {
    return new Response(null, { status: 401, headers: PRIVATE });
  }

  const played = request.headers.get(PLAYED_AS_HEADER);

  if (played !== null && !playedAs(userId, played)) {
    return Response.json(
      { reason: "another-account" },
      { status: ANOTHER_ACCOUNT, headers: PRIVATE },
    );
  }

  return userId;
}
