import { createAuthClient } from "better-auth/react";

/**
 * Better Auth in the browser: social and email sign-in, linking a provider, signing
 * out and deleting the account. Pages read the session on the server
 * (`getCurrentUser`, ADR 0018).
 */
export const authClient = createAuthClient();
