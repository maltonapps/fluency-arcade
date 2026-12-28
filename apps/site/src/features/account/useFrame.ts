import { useRouteLoaderData } from "react-router";

import type { loader } from "../../routes/account";

/** What the signed-in pages' layout read (`routes/account.tsx`). */
export function useFrame() {
  const frame = useRouteLoaderData<typeof loader>("routes/account");

  if (!frame) {
    throw new Error("A signed-in page is outside its layout");
  }

  return frame;
}
