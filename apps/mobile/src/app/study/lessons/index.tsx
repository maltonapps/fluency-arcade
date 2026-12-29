import { getPackShell } from "@fluency-arcade/core/packs/index";
import { Redirect } from "expo-router";

import { TopicsScreen } from "@/features/lessons/TopicsScreen";
import { useSettings } from "@/features/settings/SettingsProvider";
import { WideScreen } from "@/lib/WideScreen";

/** The topics screen of word lessons (#1342), the hub's LESSONS card. */
export default function LessonsPage() {
  const { packId } = useSettings();

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return (
    <WideScreen frame="menu">
      <TopicsScreen pack={getPackShell(packId)} />
    </WideScreen>
  );
}
