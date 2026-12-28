/**
 * Signs the account out: first removes what it read from the app and the
 * phone (`dropReads`), then asks the server (`request`, Better Auth's
 * sign-out). In this order because Better Auth's Expo plugin ends the
 * session on the phone before it asks: with no connection, or when the
 * server refuses, the player is signed out here all the same. Gives whether
 * the server answered that it is done.
 */
export async function signOut(
  dropReads: () => Promise<void>,
  request: () => Promise<{ error: unknown }>,
): Promise<boolean> {
  await dropReads();

  try {
    // Better Auth reports a refused sign-out in `error`, not by throwing.
    const { error } = await request();

    return error == null;
  } catch {
    return false;
  }
}
