import { Redirect } from "expo-router";
import { Suspense } from "react";

import { Screen } from "@/components/Screen";
import { useSettings } from "@/features/settings/SettingsProvider";
import { SceneList } from "@/features/story/SceneList";
import { useShownScenes } from "@/features/story/useShownScenes";

/** Story mode's scene list in the chosen language (#782). */
export default function StoryPage() {
  const { packId } = useSettings();

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return (
    <Suspense fallback={<Screen>{null}</Screen>}>
      <Scenes packId={packId} />
    </Suspense>
  );
}

/** The list, once the pack's scenes are read; a pack without story mode goes back to the hub. */
function Scenes({ packId }: { packId: string }) {
  const { scenes, hasPremium } = useShownScenes(packId);

  if (scenes.length === 0) {
    return <Redirect href="/" />;
  }

  return <SceneList packId={packId} scenes={scenes} hasPremium={hasPremium} />;
}
