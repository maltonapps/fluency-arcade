import {
  type FreshSessionFailure,
  freshSessionFailureOf,
} from "@fluency-arcade/core/features/account/freshSession";
import type {
  ProviderId,
  SignInMethod,
} from "@fluency-arcade/core/features/account/providers";
import { playedAsHeaders } from "@fluency-arcade/core/lib/playedAsHeader";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useInFlight } from "@/lib/useInFlight";

import { accountsQuery } from "./accountQueries";
import { authClient } from "./authClient";
import type { LinkFailure } from "./linkFailure";
import { linkWith, refusedLink } from "./providerSignIn";

/** Why the last LINK or UNLINK didn't happen, and of which method. */
export type MethodFailure =
  | { action: "unlink"; method: SignInMethod; failure: FreshSessionFailure }
  | { action: "link"; provider: ProviderId; failure: LinkFailure };

/** A LINK the provider refused on its own page, which came back here. */
function cameBackFailed(): MethodFailure | null {
  const provider = refusedLink();

  return provider && { action: "link", provider, failure: "failed" };
}

/**
 * LINK and UNLINK on the account page's sign-in methods, one at a time, as
 * the web's, for `account`, the one the page shows; the server refuses them
 * when another one is signed in: `busy` is the method being linked or unlinked, and `failed`
 * why the last one didn't happen. Either way the linked methods are read
 * again.
 */
export function useMethodActions(account: string) {
  const queryClient = useQueryClient();
  // The method being linked or unlinked; one at a time.
  const { busy, start, stop } = useInFlight<SignInMethod>();
  const [failed, setFailed] = useState<MethodFailure | null>(cameBackFailed);

  const run = async (
    method: SignInMethod,
    action: () => Promise<MethodFailure | null>,
  ) => {
    if (!start(method)) {
      return;
    }

    setFailed(null);
    setFailed(await action());
    await queryClient.invalidateQueries(accountsQuery);
    stop();
  };

  const link = (provider: ProviderId) =>
    run(provider, async () => {
      let failure: LinkFailure | null;

      try {
        failure = await linkWith(account, provider);
      } catch {
        // Offline, or the sheet failed: the same line as a refused link.
        failure = "failed";
      }

      return failure && { action: "link", provider, failure };
    });

  /** Unlinks the method by its account row's id (`accountsQuery`). */
  const unlink = (method: SignInMethod, accountId: string) =>
    run(method, async () => {
      let failure: FreshSessionFailure | null;

      try {
        // Better Auth refuses the last method and a stale session.
        const { error } = await authClient.unlinkAccount(
          { accountId },
          { headers: playedAsHeaders(account) },
        );

        failure = error ? freshSessionFailureOf(error.code) : null;
      } catch {
        // Offline: the same line as a refused unlink.
        failure = "failed";
      }

      return failure && { action: "unlink", method, failure };
    });

  return { busy, failed, link, unlink };
}
