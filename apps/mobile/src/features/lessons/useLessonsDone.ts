import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { api } from "@/features/account/api";
import { authClient } from "@/features/account/authClient";

import { deviceLessons } from "./deviceLessons";
import { lessonsQuery } from "./lessonsQuery";
import { lessonsShown } from "./lessonsShown";

/** The done lessons LESSONS shows in a pack, and whether they are enough to say which is next (`lessonsShown`). */
export function useLessonsDone(packId: string) {
  // The account's screens only (ADR 0008): "" is the moment it signs out.
  const account = authClient.useSession().data?.user.id ?? "";
  const { data: held } = useQuery({
    ...deviceLessons.query(packId, account),
    enabled: account !== "",
  });
  const { data, isPending, failureCount, isPaused } = useQuery(
    lessonsQuery(packId, api),
  );

  return lessonsShown(held, { data, isPending, failureCount, isPaused });
}

/**
 * As LESSONS opens, sends the account the lessons this device still holds:
 * those from before accounts kept them (#1481), and its own whose send failed.
 */
export function useSendHeldLessons() {
  const queryClient = useQueryClient();
  const account = authClient.useSession().data?.user.id;

  useEffect(() => {
    if (account != null) {
      void deviceLessons.send(queryClient, account);
    }
  }, [queryClient, account]);
}
