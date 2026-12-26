import { breakdownGrammar } from "@fluency-arcade/core/features/story/scenes";
import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { Suspense, use } from "react";

import { Screen } from "@/components/Screen";
import { useSettings } from "@/features/settings/SettingsProvider";
import { ListenScreen } from "@/features/story/ListenScreen";
import { useScenes } from "@/features/story/storyQueries";
import { goBack } from "@/lib/goBack";

/** A scene's LISTEN step (#782). */
export default function ListenPage() {
  const { sceneId } = useLocalSearchParams();
  const { packId } = useSettings();

  if (packId == null) {
    return <Redirect href="/" />;
  }

  return (
    <Suspense fallback={<Screen>{null}</Screen>}>
      <Listen packId={packId} sceneId={sceneId} />
    </Suspense>
  );
}

/** LISTEN, once the pack's grammar points, its scenes and the device's voices are read; a scene it doesn't have goes back to the list. */
function Listen({
  packId,
  sceneId,
}: {
  packId: string;
  sceneId: string | string[] | undefined;
}) {
  const router = useRouter();
  const pack = use(loadPack(packId));
  const scene = useScenes(packId).find((s) => s.id === sceneId);

  if (!scene) {
    return <Redirect href="/story" />;
  }

  return (
    <ListenScreen
      packId={packId}
      scene={scene}
      grammar={breakdownGrammar(scene, pack.grammar)}
      target={getPackShell(packId).meta.target}
      onBack={() => goBack(router, `/story/${scene.id}`)}
    />
  );
}
