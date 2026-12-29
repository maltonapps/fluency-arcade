/**
 * The header an app names the account a save was made as in. The server
 * refuses the save with `ANOTHER_ACCOUNT` when another one is signed in. A
 * header, not a field of the body: a server from before it, which drops a
 * duel with a field it doesn't know, still saves the game.
 */
export const PLAYED_AS_HEADER = "X-Played-As";

/** The headers of a request that may only reach `account`. */
export const playedAsHeaders = (account: string) => ({
  [PLAYED_AS_HEADER]: account,
});

/** 412, Precondition Failed: 409 is taken, by START's answer for a training that can't be played. */
export const ANOTHER_ACCOUNT = 412;
