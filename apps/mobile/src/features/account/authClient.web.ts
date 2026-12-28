import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import { ACCOUNT_FIELDS } from "./accountFields";

/**
 * Better Auth in a browser: its normal web client, on the page's own
 * address. The session is the server's cookie, which scripts can't read, so
 * nothing of it is kept in page storage.
 */
export const authClient = createAuthClient({
  plugins: [inferAdditionalFields(ACCOUNT_FIELDS)],
});
