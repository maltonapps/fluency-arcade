"use server";

import { changePlayerLangOf } from "@fluency-arcade/server/features/account/playerLangChange";
import { playedAs } from "@fluency-arcade/server/playedAs";
import { updateTag } from "next/cache";

import { USER_TAG } from "../../../server/data/user";
import { signedInUserId } from "../../../server/signedIn";

/**
 * I SPEAK's SAVE: the signed-in account's player language (#1059),
 * `account` being the one the language step shows. Once
 * saved, the account read with each page updates at once, so the language
 * step it opens from shows the new language's courses where it is. False
 * for a guest, an account shown that is no longer the one signed in, or a
 * value that isn't an interface language.
 */
export async function changePlayerLang(
  account: unknown,
  input: unknown,
): Promise<boolean> {
  const userId = playedAs(await signedInUserId(), account);

  if (!userId || !(await changePlayerLangOf(userId, input))) {
    return false;
  }

  updateTag(USER_TAG);

  return true;
}
