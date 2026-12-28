/**
 * What the session's user has besides Better Auth's own fields: the
 * account's username, which the server gives at sign-up, and its player
 * language (I SPEAK), null until one is saved.
 */
export const ACCOUNT_FIELDS = {
  user: {
    username: { type: "string", required: false, input: false },
    playerLang: { type: "string", required: false, input: false },
  },
} as const;
