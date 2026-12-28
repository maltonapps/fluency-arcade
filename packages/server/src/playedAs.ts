/**
 * The account a finished game may be saved to: the session's, and only when
 * the browser says the game was played as it. Another account can sign in
 * from another tab while a game is played or waits for TRY AGAIN. `played`
 * comes from the browser, so it is only ever compared, never written to.
 */
export const playedAs = (
  sessionUserId: string | null,
  played: unknown,
): string | null => (sessionUserId === played ? sessionUserId : null);
