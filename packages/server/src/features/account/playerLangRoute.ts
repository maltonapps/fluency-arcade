import { saverOf } from "../../playedAs.ts";
import { bodyField } from "./bodyField.ts";

/**
 * I SPEAK's POST, for the mobile app, which can't call the web's server
 * action: changes the signed-in account's player language to `{ lang }` and
 * answers `{ saved }`, false for a value that isn't a player language. The
 * session and the change are passed in so it can be tested without a
 * database (`src/routes/` passes the real ones). 401 for a guest or 412
 * for a change made as another account (`saverOf`), 400 for a body that isn't JSON. The session cookie is SameSite=Lax, so another
 * site's page can't send it with a POST; the app sends it by hand.
 */
export function playerLangPost(deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  changePlayerLang: (userId: string, input: unknown) => Promise<boolean>;
}) {
  return async function POST(request: Request) {
    const userId = await saverOf(deps.currentUserId, request);

    if (userId instanceof Response) {
      return userId;
    }

    const lang = await bodyField(request, "lang");

    if (!lang) {
      return new Response(null, { status: 400 });
    }

    return Response.json({
      saved: await deps.changePlayerLang(userId, lang.value),
    });
  };
}
