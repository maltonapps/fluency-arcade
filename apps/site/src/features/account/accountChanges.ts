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

import { isSignedInAs } from "@fluency-arcade/web-ui/features/account/accountCalls.ts";
import { authClient } from "@fluency-arcade/web-ui/features/account/authClient.ts";

/** Changes the username of the account `id`; null once saved, else why not. Rejects offline. */
export async function changeUsername(
  id: string,
  username: unknown,
): Promise<UsernameFailure | null> {
  if (!(await isSignedInAs(id))) {
    return "failed";
  }

  const response = await fetch(usernameAddress(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username }),
  });

  return response.ok ? usernameAnswerOf(await response.json()) : "failed";
}

/** Unlinks a sign-in method from the account `id`; null once unlinked, else why not. Better Auth refuses the last one, and a session signed in over a day ago. */
export async function unlink(
  id: string,
  method: SignInMethod,
): Promise<FreshSessionFailure | null> {
  if (!(await isSignedInAs(id))) {
    return "failed";
  }

  const { data } = await authClient.listAccounts();
  const row = data?.find((a) => a.providerId === method);

  if (!row) {
    return "failed";
  }

  const { error } = await authClient.unlinkAccount({ accountId: row.id });

  return error && freshSessionFailureOf(error.code);
}
