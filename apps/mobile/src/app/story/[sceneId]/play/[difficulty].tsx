import { STORY_DIFFICULTIES } from "@fluency-arcade/core/config/game";
import { nextScene } from "@fluency-arcade/core/features/story/sceneList";
import type { StoryDifficulty } from "@fluency-arcade/core/features/story/storyRounds";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { useQuery } from "@tanstack/react-query";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { Suspense, use, useState } from "react";

import { Screen } from "@/components/Screen";
import { useSettings } from "@/features/settings/SettingsProvider";
import { SceneRedirect } from "@/features/story/SceneRedirect";
import { StoryGame } from "@/features/story/StoryGame";
import { storyQuery } from "@/features/story/storyQueries";
import { useOpenScene } from "@/features/story/useOpenScene";
import { useShownScenes } from "@/features/story/useShownScenes";
import { goBack } from "@/lib/goBack";

/** A scene's game at the difficulty in the route (#782). */
export default function StoryPlayPage() {
  const { sceneId, difficulty } = useLocalSearchParams();
  const { packId } = useSettings();
  const level = STORY_DIFFICULTIES.find((d) => d === difficulty);

  if (packId == null) {
    return <Redirect href="/" />;
  }

  if (!level) {
    return <Redirect href="/story" />;
  }

  return (
    <Suspense fallback={<Screen>{null}</Screen>}>
      <Game packId={packId} sceneId={sceneId} difficulty={level} />
    </Suspense>
  );
}

/**
 * The game, once the pack's words and scenes are read; one that
 * can't open goes elsewhere (`useOpenScene`), but a game once open is played
 * to its end, premium ending part way or not (#1471). NEXT SCENE is the one
 * after it not yet cleared nor locked, counting this one cleared.
 */
function Game({
  packId,
  sceneId,
  difficulty,
}: {
  packId: string;
  sceneId: string | string[] | undefined;
  difficulty: StoryDifficulty;
}) {
  const router = useRouter();
  const pack = use(loadPack(packId));
  const { scenes, hasPremium } = useShownScenes(packId);
  const opened = useOpenScene(packId, sceneId);
  const [playing, setPlaying] = useState(opened.scene);
  const { data } = useQuery(storyQuery(packId));

  if (opened.scene && opened.scene !== playing) {
    setPlaying(opened.scene);
  }

  const scene = playing?.id === sceneId ? playing : null;

  if (!scene) {
    return <SceneRedirect to={opened.scene ? null : opened.elsewhere} />;
  }

  const next = nextScene(
    scenes,
    { ...data?.cleared, [scene.id]: difficulty },
    scene.id,
    hasPremium,
  );

  return (
    <StoryGame
      key={`${scene.id}-${difficulty}`}
      pack={pack}
      scene={scene}
      difficulty={difficulty}
      nextSceneId={next ? next.id : null}
      onBack={() => goBack(router, `/story/${scene.id}`)}
      onScene={(id) =>
        id === scene.id
          ? router.dismissTo(`/story/${id}`)
          : router.replace(`/story/${id}`)
      }
    />
  );
}
