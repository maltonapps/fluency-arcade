import {
  type FreshSessionFailure,
  freshSessionFailureOf,
} from "@fluency-arcade/core/features/account/freshSession";

/**
 * Deletes the account: asks the server (`request`, Better Auth's delete),
 * and only once it is gone removes what the phone holds of it (`forget`), as
 * a refused delete leaves the account to play on with it. Gives why it
 * wasn't deleted, null when it was.
 */
export async function deleteAccount(
  request: () => Promise<{ error: { code?: string } | null }>,
  forget: () => Promise<void>,
): Promise<FreshSessionFailure | null> {
  try {
    // Better Auth reports a refused delete in `error`, not by throwing.
    const { error } = await request();

    if (error) {
      return freshSessionFailureOf(error.code);
    }
  } catch {
    // Offline: the account is untouched.
    return "failed";
  }

  await forget();

  return null;
}
