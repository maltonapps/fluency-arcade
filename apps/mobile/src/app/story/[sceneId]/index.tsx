import { Redirect, useLocalSearchParams } from "expo-router";
import { Suspense } from "react";

import { Screen } from "@/components/Screen";
import { useSettings } from "@/features/settings/SettingsProvider";
import { SceneRedirect } from "@/features/story/SceneRedirect";
import { SceneScreen } from "@/features/story/SceneScreen";
import { useOpenScene } from "@/features/story/useOpenScene";

/** A scene's page in the chosen language (#782). */
export default function ScenePage() {
  const { sceneId } = useLocalSearchParams();
  const { packId } = useSettings();

  if (packId == null) {
    return <Redirect href="/" />;
  }

  return (
    <Suspense fallback={<Screen>{null}</Screen>}>
      <Scene packId={packId} sceneId={sceneId} />
    </Suspense>
  );
}

/** The page, once the pack's scenes are read; one that can't open goes elsewhere (`useOpenScene`). */
function Scene({
  packId,
  sceneId,
}: {
  packId: string;
  sceneId: string | string[] | undefined;
}) {
  const opened = useOpenScene(packId, sceneId);

  if (!opened.scene) {
    return <SceneRedirect to={opened.elsewhere} />;
  }

  const { scene } = opened;

  return <SceneScreen packId={packId} scene={scene} />;
}
