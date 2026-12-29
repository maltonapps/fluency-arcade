import {
  type FreshSessionFailure,
  freshSessionFailureOf,
} from "@fluency-arcade/core/features/account/freshSession";
import type { SignInMethod } from "@fluency-arcade/core/features/account/providers";
import {
  usernameAnswerOf,
  type UsernameFailure,
} from "@fluency-arcade/core/features/account/usernameFailure";
import { usernameAddress } from "@fluency-arcade/core/lib/apiAddresses";
import {
  ANOTHER_ACCOUNT,
  playedAsHeaders,
} from "@fluency-arcade/core/lib/playedAsHeader";

import { authClient } from "@fluency-arcade/web-ui/features/account/authClient.ts";

/** Changes the username of the account `id`; null once saved, else why not: `ANOTHER_ACCOUNT` when another one is signed in. Rejects offline. */
export async function changeUsername(
  id: string,
  username: unknown,
): Promise<UsernameFailure | typeof ANOTHER_ACCOUNT | null> {
  const response = await fetch(usernameAddress(), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...playedAsHeaders(id) },
    body: JSON.stringify({ username }),
  });

  if (response.status === ANOTHER_ACCOUNT) {
    return ANOTHER_ACCOUNT;
  }

  return response.ok ? usernameAnswerOf(await response.json()) : "failed";
}

/** Unlinks a sign-in method from the account `id`; null once unlinked, else why not: `ANOTHER_ACCOUNT` when another one is signed in. The server also refuses for the last method, and for a session signed in over a day ago. */
export async function unlink(
  id: string,
  method: SignInMethod,
): Promise<FreshSessionFailure | typeof ANOTHER_ACCOUNT | null> {
  const { data } = await authClient.listAccounts();
  const row = data?.find((a) => a.providerId === method);

  if (!row) {
    return "failed";
  }

  const { error } = await authClient.unlinkAccount(
    { accountId: row.id },
    { headers: playedAsHeaders(id) },
  );

  if (error?.status === ANOTHER_ACCOUNT) {
    return ANOTHER_ACCOUNT;
  }

  return error && freshSessionFailureOf(error.code);
}
