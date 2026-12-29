"use server";

import type { UsernameFailure } from "@fluency-arcade/core/features/account/usernameFailure";
import { changeUsernameOf } from "@fluency-arcade/server/features/account/usernameChange";
import { playedAs } from "@fluency-arcade/server/playedAs";
import { updateTag } from "next/cache";

import { USER_TAG } from "../../../server/data/user";
import { signedInUserId } from "../../../server/signedIn";

/**
 * Change the signed-in account's username, `account` being the one the page
 * shows, checked against every rule. Null once saved, which updates the
 * account read with each page at once; else why not, "failed" when the
 * account shown is no longer the one signed in.
 */
export async function changeUsername(
  account: unknown,
  input: unknown,
): Promise<UsernameFailure | null> {
  const userId = playedAs(await signedInUserId(), account);

  if (!userId) {
    return "failed";
  }

  const failure = await changeUsernameOf(userId, input);

  if (!failure) {
    updateTag(USER_TAG);
  }

  return failure;
}
