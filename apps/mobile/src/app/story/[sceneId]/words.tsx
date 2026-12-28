import { loadPack } from "@fluency-arcade/core/packs/index";
import { Redirect, useLocalSearchParams } from "expo-router";
import { Suspense, use } from "react";

import { Screen } from "@/components/Screen";
import { useSettings } from "@/features/settings/SettingsProvider";
import { SceneRedirect } from "@/features/story/SceneRedirect";
import { useOpenScene } from "@/features/story/useOpenScene";
import { WordsScreen } from "@/features/story/WordsScreen";

/** A scene's WORDS step (#782). */
export default function WordsPage() {
  const { sceneId } = useLocalSearchParams();
  const { packId } = useSettings();

  if (packId == null) {
    return <Redirect href="/" />;
  }

  return (
    <Suspense fallback={<Screen>{null}</Screen>}>
      <Words packId={packId} sceneId={sceneId} />
    </Suspense>
  );
}

/** WORDS, once the pack's words and scenes are read; one that can't open goes elsewhere (`useOpenScene`). */
function Words({
  packId,
  sceneId,
}: {
  packId: string;
  sceneId: string | string[] | undefined;
}) {
  const pack = use(loadPack(packId));
  const opened = useOpenScene(packId, sceneId);

  if (!opened.scene) {
    return <SceneRedirect to={opened.elsewhere} />;
  }

  const { scene } = opened;

  return <WordsScreen pack={pack} scene={scene} />;
}
