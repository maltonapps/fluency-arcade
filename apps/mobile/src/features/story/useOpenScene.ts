import { isPremiumLocked } from "@fluency-arcade/core/features/story/sceneList";
import type { Scene } from "@fluency-arcade/core/packs/types";

import { useShownScenes } from "./useShownScenes";

/** Where a scene's route goes when the scene can't open; `null` while that isn't known. */
export type SceneElsewhere = "/story" | "/premium" | null;

/**
 * The scene a route names, or where the route goes instead
 * (`SceneRedirect`): the list for one the pack doesn't have, the premium
 * screen for a premium story the account can't open (#1471), and nowhere yet
 * while the server's first word on premium is on the way. Suspends until the
 * pack's scenes are read.
 */
export function useOpenScene(
  packId: string,
  sceneId: string | string[] | undefined,
): { scene: Scene } | { scene: null; elsewhere: SceneElsewhere } {
  const { scenes, hasPremium, asking } = useShownScenes(packId);
  const scene = scenes.find((s) => s.id === sceneId);

  if (!scene) {
    return { scene: null, elsewhere: asking ? null : "/story" };
  }

  return isPremiumLocked(scene, hasPremium)
    ? { scene: null, elsewhere: "/premium" }
    : { scene };
}
