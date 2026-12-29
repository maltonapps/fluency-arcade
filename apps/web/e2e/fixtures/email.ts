import { RESET_PATH } from "@fluency-arcade/core/features/account/emailPanel";
import * as schema from "@fluency-arcade/server/schema";
import { createEmailVerificationToken } from "better-auth/api";
import { and, desc, eq, like } from "drizzle-orm";

import { secret, testDb } from "./signedIn";

/**
 * The emails' links, made the way the server makes them, since the tests
 * send no email (no `RESEND_API_KEY`): the confirm link is signed with the
 * app's secret, the reset link's code is read from the test database.
 */

/** The confirm-your-email link sent to `email` at sign-up, which then opens `next`. */
export async function confirmLink(email: string, next = "/") {
  const token = await createEmailVerificationToken(secret(), email);

  return `/api/auth/verify-email?token=${token}&callbackURL=${encodeURIComponent(next)}`;
}

/** The last FORGOT PASSWORD? link sent to `email`, which then opens `next`. */
export async function resetLink(email: string, next = RESET_PATH) {
  const row = (
    await testDb
      .select({ identifier: schema.verification.identifier })
      .from(schema.verification)
      .innerJoin(schema.user, eq(schema.user.id, schema.verification.value))
      .where(
        and(
          eq(schema.user.email, email),
          like(schema.verification.identifier, "reset-password:%"),
        ),
      )
      .orderBy(desc(schema.verification.createdAt))
      .limit(1)
  ).at(0);

  if (!row) {
    throw new Error(`No reset link was made for ${email}.`);
  }

  const token = row.identifier.slice("reset-password:".length);

  return `/api/auth/reset-password/${token}?callbackURL=${encodeURIComponent(next)}`;
}
