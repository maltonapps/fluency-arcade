import type { StoryProgress } from "@fluency-arcade/core/features/story/storyRead";
import type { Scene } from "@fluency-arcade/core/packs/types";
import { cacheLife, cacheTag } from "next/cache";

import { STORY_TAG } from "../../../../server/cacheTags";
import { readStoryProgress } from "./storyProgress";

import "server-only";

/**
 * `readStoryProgress`, cached in this browser's router; a story game
 * recorded updates `STORY_TAG`.
 */
export async function loadStoryProgress(
  userId: string,
  packId: string,
  scenes: readonly Scene[],
): Promise<StoryProgress> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(STORY_TAG);

  return readStoryProgress(userId, packId, scenes);
}
