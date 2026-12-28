"use server";

import { changePlayerLangOf } from "@fluency-arcade/server/features/account/playerLangChange";
import { updateTag } from "next/cache";

import { USER_TAG } from "../../../server/data/user";
import { signedInUserId } from "../../../server/signedIn";

/**
 * I SPEAK's SAVE: the signed-in account's player language (#1059). Once
 * saved, the account read with each page updates at once, so the language
 * step it opens from shows the new language's courses where it is. False
 * for a guest or a value that isn't an interface language.
 */
export async function changePlayerLang(input: unknown): Promise<boolean> {
  const userId = await signedInUserId();

  if (!userId || !(await changePlayerLangOf(userId, input))) {
    return false;
  }

  updateTag(USER_TAG);

  return true;
}
