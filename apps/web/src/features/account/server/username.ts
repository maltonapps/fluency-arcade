"use server";

import type { UsernameFailure } from "@fluency-arcade/core/features/account/usernameFailure";
import { changeUsernameOf } from "@fluency-arcade/server/features/account/usernameChange";
import { updateTag } from "next/cache";

import { USER_TAG } from "../../../server/data/user";
import { signedInUserId } from "../../../server/signedIn";

/**
 * Change the signed-in account's username, checked against every rule.
 * Null once saved, which updates the account read with each page at once;
 * else why not.
 */
export async function changeUsername(
  input: unknown,
): Promise<UsernameFailure | null> {
  const userId = await signedInUserId();

  if (!userId) {
    return "failed";
  }

  const failure = await changeUsernameOf(userId, input);

  if (!failure) {
    updateTag(USER_TAG);
  }

  return failure;
}
