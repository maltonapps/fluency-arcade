import { Redirect } from "expo-router";

import { ArcadeList } from "@/features/arcade/ArcadeList";
import { useSettings } from "@/features/settings/SettingsProvider";
import { WideScreen } from "@/lib/WideScreen";

/** The ARCADE list (#823), in the chosen language. */
export default function ArcadePage() {
  const { packId } = useSettings();

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return (
    <WideScreen frame="menu">
      <ArcadeList packId={packId} />
    </WideScreen>
  );
}
