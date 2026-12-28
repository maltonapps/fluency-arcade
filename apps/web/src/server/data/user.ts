import {
  linkedMethods,
  type SignInMethod,
} from "@fluency-arcade/core/features/account/providers";
import {
  type InterfaceLang,
  isInterfaceLang,
} from "@fluency-arcade/core/i18n/interfaceLangs";
import { getAuth } from "@fluency-arcade/server/auth";
import { getDb } from "@fluency-arcade/server/db";
import { nameInErrorReports } from "@fluency-arcade/server/errorReports";
import { giveUsername } from "@fluency-arcade/server/features/account/usernameStore";
import { account, user } from "@fluency-arcade/server/schema";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { headers } from "next/headers";
import { cache } from "react";

import "server-only";

/** The signed-in player, as much of the account as the screens show. */
export type AccountUser = {
  id: string;
  name: string;
  /** The account's username, shown on the account page (#364). */
  username: string;
  /** The sign-in methods linked to the account, in the sign-in panel's order, email and password last. */
  methods: SignInMethod[];
  /** The account's email, shown on the account page's EMAIL method. */
  email: string;
  /** The player language set in I SPEAK (#1059); null follows the browser's language. */
  savedLang: InterfaceLang | null;
};

/** Updated when the player changes their username or I SPEAK. */
export const USER_TAG = "user";

/**
 * The signed-in player, or null for a guest. Better Auth's cookie cache
 * spares the database the session read (#238); the linked sign-in methods
 * are one more read, so the account page opens fully drawn. Private, so a
 * page's prefetch can include it (a prerender may not wait on the database
 * outside a cache scope), kept by this browser's router for minutes like
 * the cookie cache; signing out renders the page again. An account made
 * before usernames is given one here, on its first read (#364).
 */
async function readCurrentUser(): Promise<AccountUser | null> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(USER_TAG);

  const session = await getAuth().api.getSession({ headers: await headers() });

  if (!session) {
    return null;
  }

  const { id, name, email } = session.user;
  const db = getDb();
  const [rows, users] = await Promise.all([
    db
      .select({ providerId: account.providerId })
      .from(account)
      .where(eq(account.userId, id)),
    db
      .select({ username: user.username, playerLang: user.playerLang })
      .from(user)
      .where(eq(user.id, id)),
  ]);

  const saved = users.at(0)?.playerLang;

  return {
    id,
    name,
    username: users.at(0)?.username ?? (await giveUsername(id, name)),
    methods: linkedMethods(rows.map((r) => r.providerId)),
    email,
    savedLang: isInterfaceLang(saved) ? saved : null,
  };
}

/**
 * The signed-in player for this request, read once per render. A request
 * read, so it sits behind a page's `<Suspense>`. The request's error reports
 * carry the account id, nothing else about the player (ADR 0020).
 */
export const getCurrentUser = cache(async () => {
  const current = await readCurrentUser();

  nameInErrorReports(current?.id ?? null);

  return current;
});
