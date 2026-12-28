import { and, eq, isNull } from "drizzle-orm";

import { getDb } from "../../../server/db";
import { isDuplicate } from "../../../server/dbErrors";
import { user } from "../../../server/schema";
import { generateUsername } from "./usernames";

/**
 * Gives an account its first username: a new one at sign-up, one made
 * before usernames on its first read that finds none. One conditional
 * update per try, so two at the same time keep whichever name landed
 * first, and both return that one.
 */
export async function giveUsername(
  userId: string,
  name: string,
): Promise<string> {
  const db = getDb();
  const claim = async (candidate: string) => {
    try {
      await db
        .update(user)
        .set({ username: candidate })
        .where(and(eq(user.id, userId), isNull(user.username)));

      return true;
    } catch (error) {
      if (isDuplicate(error)) {
        return false;
      }

      throw error;
    }
  };
  const generated = await generateUsername(name, claim);
  const after = await db
    .select({ username: user.username })
    .from(user)
    .where(eq(user.id, userId));

  return after.at(0)?.username ?? generated;
}

/** Give the account this username: false if another account has it, ignoring case. */
export async function saveUsername(
  userId: string,
  username: string,
): Promise<boolean> {
  try {
    await getDb().update(user).set({ username }).where(eq(user.id, userId));

    return true;
  } catch (error) {
    if (isDuplicate(error)) {
      return false;
    }

    throw error;
  }
}
