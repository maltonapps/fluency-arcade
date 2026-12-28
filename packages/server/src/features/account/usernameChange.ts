import type { UsernameFailure } from "@fluency-arcade/core/features/account/usernameFailure";

import { checkUsername } from "./usernames.ts";
import { saveUsername } from "./usernameStore.ts";

/**
 * Change an account's username, checked against every rule: the one change
 * behind the web's server action and the mobile app's route. Null once
 * saved; else why not.
 */
export async function changeUsernameOf(
  userId: string,
  input: unknown,
): Promise<UsernameFailure | null> {
  const checked = checkUsername(input);

  if (!checked.ok) {
    return checked.problem;
  }

  if (!(await saveUsername(userId, checked.username))) {
    return "taken";
  }

  return null;
}
