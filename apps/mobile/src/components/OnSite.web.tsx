import { useEffect } from "react";

import { Loading } from "@/components/Loading";
import { SITE_URL } from "@/config/addresses";

/** A page the website has and the game app's web version doesn't: goes there in this one's place, so the browser's back skips it. */
export function OnSite({ path }: { path: string }) {
  useEffect(() => {
    window.location.replace(`${SITE_URL}${path}`);
  }, [path]);

  return <Loading />;
}
