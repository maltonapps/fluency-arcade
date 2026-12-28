import { changeUsernameOf } from "@/features/account/server/usernameChange";
import { usernamePost } from "@/features/account/server/usernameRoute";
import { currentUserId } from "@/server/auth";

/**
 * Change the signed-in account's username, for the mobile app: the same
 * change as the web's `changeUsername` server action. The web's copy of the
 * account is private to each browser's router, so nothing is expired here:
 * the web shows the new name on its next load.
 */
export const POST = usernamePost({
  currentUserId,
  changeUsername: changeUsernameOf,
});
