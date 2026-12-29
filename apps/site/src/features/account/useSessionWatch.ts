import { useEffect, useEffectEvent } from "react";
import { useRevalidator } from "react-router";

import { authClient } from "@fluency-arcade/web-ui/features/account/authClient.ts";

import type { VisitorRead } from "./accountApi";

/**
 * Reads the page again when another tab has signed out, or in as someone
 * else, so an open page never goes on showing an account that has left.
 * Better Auth's client asks who is signed in as the page opens, as it comes
 * back to the front, and when another tab says it changed.
 */
export function useSessionWatch(visitor: VisitorRead) {
  const { data, isPending, error } = authClient.useSession();
  const { revalidate } = useRevalidator();

  // Undefined while it isn't known: no answer isn't a sign-out.
  const now = isPending || error ? undefined : (data?.user.id ?? null);

  const onAnswer = useEffectEvent(() => {
    if (
      now !== undefined &&
      visitor !== "failed" &&
      now !== (visitor?.id ?? null)
    ) {
      void revalidate();
    }
  });

  useEffect(() => {
    onAnswer();
  }, [now]);
}
