import { RULES } from "@fluency-arcade/core/config/game";
import {
  isStoryRun,
  type StoryRunCheck,
} from "@fluency-arcade/core/features/story/storyRecord";
import { loadScenes } from "@fluency-arcade/core/packs/index";

/**
 * Whether a story duel sent to word history (#594) is one of the pack's
 * scenes could have dealt (`isStoryRun`): its rounds the scene's YOU lines
 * in order, under the difficulty's prompt kind and their lines' items.
 */
export async function isSceneRun(
  d: StoryRunCheck & { packId: string; sceneId: string },
): Promise<boolean> {
  const scene = (await loadScenes(d.packId)).find((s) => s.id === d.sceneId);

  return scene != null && isStoryRun(d, scene, RULES.startHearts);
}
