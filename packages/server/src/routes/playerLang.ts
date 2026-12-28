import { changePlayerLangOf } from "@/features/account/server/playerLangChange";
import { playerLangPost } from "@/features/account/server/playerLangRoute";
import { currentUserId } from "@/server/auth";

/**
 * Change the signed-in account's player language (I SPEAK), for the mobile
 * app: the same change as the web's `changePlayerLang` server action. The
 * web's copy of the account is private to each browser's router, so nothing
 * is expired here: the web shows the new language on its next load.
 */
export const POST = playerLangPost({
  currentUserId,
  changePlayerLang: changePlayerLangOf,
});
