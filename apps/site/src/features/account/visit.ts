import { courseLang } from "@fluency-arcade/core/i18n/courseLang";
import { MESSAGES } from "@fluency-arcade/core/i18n/messages";
import { getPackShell } from "@fluency-arcade/core/packs/index";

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
 * with, and the `frame` its screen shows whatever the page. A page whose read
 * doesn't depend on the player passes it as `readPage`, to start beside
 * finding out who that is.
 */
export async function readVisit<Page = null>(
  request: Request,
  settings: { PLAY_URL: string; API_URL: string },
  readPage?: (read: AccountRead, packId: string) => Promise<Page>,
) {
  const { packId, asked, setCookie } = courseOf(request);
  const read = accountApi(request, settings.API_URL);
  const page = mayBeSignedIn(request) ? readPage?.(read, packId) : undefined;
  const answer = await orFailed(readPlayer(read));
  const player = answer === "failed" ? null : answer;
  const lang = courseLang(packId);

  return {
    packId,
    read,
    /** Null for a visitor who isn't signed in, or when that couldn't be read. */
    player,
    /** `readPage`'s, on its way; null without a player to show it to. */
    page: (player && page) ?? null,
    text: await MESSAGES[lang](),
    headers: setCookie ? { "Set-Cookie": setCookie } : undefined,
    frame: {
      lang,
      shell: getPackShell(packId),
      app: { appUrl: settings.PLAY_URL, packId },
      asked,
      visitor: answer === "failed" ? answer : player && { name: player.name },
    },
  };
}

export type Frame = Awaited<ReturnType<typeof readVisit>>["frame"];
