"use server";

import {
  type FreshSessionFailure,
  freshSessionFailureOf,
} from "@fluency-arcade/core/features/account/freshSession";
import { PROVIDERS } from "@fluency-arcade/core/features/account/providers";
import { getAuth } from "@fluency-arcade/server/auth";
import { getDb } from "@fluency-arcade/server/db";
import { playedAs } from "@fluency-arcade/server/playedAs";
import { account } from "@fluency-arcade/server/schema";
import { isAPIError } from "better-auth/api";
import { and, eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";

import { USER_TAG } from "../../../server/data/user";
import { signedInUserId } from "../../../server/signedIn";

// A provider, or `credential`: email and password.
const methodSchema = z.enum([...PROVIDERS, "credential"]);

/**
 * Unlink one sign-in method from the signed-in account, `shown` being the
 * one the page shows, through Better Auth's own unlink, which refuses the
 * account's last method and, like a delete, a session signed in over a day
 * ago. Null once unlinked, which updates the account read with each page at
 * once; else why not, "failed" when the account shown is no longer the one
 * signed in.
 */
export async function unlinkProvider(
  shown: unknown,
  input: unknown,
): Promise<FreshSessionFailure | null> {
  const parsed = methodSchema.safeParse(input);
  const userId = playedAs(await signedInUserId(), shown);

  if (!parsed.success || !userId) {
    return "failed";
  }

  // Better Auth unlinks by its own account id, so find the method's row.
  const row = (
    await getDb()
      .select({ id: account.id })
      .from(account)
      .where(
        and(eq(account.userId, userId), eq(account.providerId, parsed.data)),
      )
  ).at(0);

  if (!row) {
    return "failed";
  }

  try {
    await getAuth().api.unlinkAccount({
      body: { accountId: row.id },
      headers: await headers(),
    });
  } catch (error) {
    if (!isAPIError(error)) {
      throw error;
    }

    // Refused (the last method, or a stale session): the page says so.
    console.warn(error.message);

    return freshSessionFailureOf(error.body?.code);
  }

  updateTag(USER_TAG);

  return null;
}
