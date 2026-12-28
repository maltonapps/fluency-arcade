"use client";

import { useEffect } from "react";

import { sendHeld } from "./heldLessons";
import { addLessons } from "./server/lessonsAdd";

/**
 * Sends the account the lessons this browser still holds for it each time
 * the topics screen opens (#1480): a guest's from before signing in, and its
 * own whose send failed. Draws nothing.
 */
export function SendHeldLessons({ account }: { account: string }) {
  useEffect(() => {
    void sendHeld(account, addLessons);
  }, [account]);

  return null;
}
