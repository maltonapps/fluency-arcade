import { courseLang } from "@fluency-arcade/core/i18n/courseLang";
import { MESSAGES } from "@fluency-arcade/core/i18n/messages";

import {
  accountApi,
  type AccountRead,
  orFailed,
  readPlayer,
} from "./accountApi";
import { courseOf } from "./course";

/** Whether the visitor may be signed in, so a read for them is worth starting: only the API can tell if they are. */
const mayBeSignedIn = (request: Request) =>
  request.headers.get("cookie")?.includes("better-auth.session_") ?? false;

/**
 * Who asks for a signed-in page and in which course: what its loader reads
 * and answers with. A page whose read
 * doesn't depend on the player passes it as `readPage`, to start beside
 * finding out who that is.
 */
export async function readVisit<Page = null>(
  request: Request,
  apiUrl: string,
  readPage?: (read: AccountRead, packId: string) => Promise<Page>,
) {
  const { packId, asked, setCookie } = courseOf(request);
  const read = accountApi(request, apiUrl);
  const page = mayBeSignedIn(request) ? readPage?.(read, packId) : undefined;
  const answer = await orFailed(readPlayer(read));
  const player = answer === "failed" ? null : answer;

  return {
    packId,
    asked,
    read,
    /** Null for a visitor who isn't signed in, or when that couldn't be read. */
    player,
    /** `readPage`'s, on its way; null without a player to show it to. */
    page: (player && page) ?? null,
    visitor:
      answer === "failed"
        ? answer
        : player && {
            id: player.id,
            name: player.name,
            premiumShown: player.premiumShown,
          },
    text: await MESSAGES[courseLang(packId)](),
    headers: setCookie ? { "Set-Cookie": setCookie } : undefined,
  };
}
