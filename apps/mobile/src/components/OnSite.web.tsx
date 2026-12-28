import { useEffect } from "react";

import { Loading } from "@/components/Loading";
import { SITE_URL } from "@/config/addresses";
import { useSettings } from "@/features/settings/SettingsProvider";

/** A page the website has and the game app's web version doesn't: goes there, in the course being played, in this one's place, so the browser's back skips it. */
export function OnSite({ path }: { path: string }) {
  const { packId } = useSettings();

  useEffect(() => {
    const course = packId ? `?course=${encodeURIComponent(packId)}` : "";

    window.location.replace(`${SITE_URL}${path}${course}`);
  }, [path, packId]);

  return <Loading />;
}
