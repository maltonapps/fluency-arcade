import { useQuery } from "@tanstack/react-query";

import { api } from "@/features/account/api";
import { authClient } from "@/features/account/authClient";

import { premiumQuery } from "./premiumQuery";

/** What the server says of premium for the signed-in account; no data until it is first read. */
export function usePremium() {
  const userId = authClient.useSession().data?.user.id;

  return useQuery({
    ...premiumQuery(userId ?? "", api),
    enabled: userId != null,
  });
}
