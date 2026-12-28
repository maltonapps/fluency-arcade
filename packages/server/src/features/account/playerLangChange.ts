import { isInterfaceLang } from "@fluency-arcade/core/i18n/interfaceLangs";
import { eq } from "drizzle-orm";

import { getDb } from "../../db.ts";
import { user } from "../../schema.ts";

/**
 * Change an account's player language (I SPEAK): the one change behind the
 * web's server action and the mobile app's route. False for a value that
 * isn't an interface language.
 */
export async function changePlayerLangOf(
  userId: string,
  input: unknown,
): Promise<boolean> {
  if (!isInterfaceLang(input)) {
    return false;
  }

  await getDb()
    .update(user)
    .set({ playerLang: input })
    .where(eq(user.id, userId));

  return true;
}
