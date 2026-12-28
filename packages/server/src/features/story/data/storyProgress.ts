import {
  sceneWordIds,
  youLines,
} from "@fluency-arcade/core/features/story/scenes";
import type {
  StoryProgress,
  StoryRead,
} from "@fluency-arcade/core/features/story/storyRead";
import { clearedDifficulty } from "@fluency-arcade/core/features/story/storyRecord";
import { loadScenes, loadWordNotes } from "@fluency-arcade/core/packs/index";
import type { Scene } from "@fluency-arcade/core/packs/types";
import { and, eq } from "drizzle-orm";

import { getDb } from "../../../../server/db";
import { duel } from "../../../../server/schema";

/**
 * Which of the pack's scenes the account has cleared (#594), from its story
 * games' rows: one that got through every YOU line. Read fresh.
 */
export async function readStoryProgress(
  userId: string,
  packId: string,
  scenes: readonly Scene[],
): Promise<StoryProgress> {
  const rows = await getDb()
    .select({
      sceneId: duel.sceneId,
      minigameId: duel.minigameId,
      stageReached: duel.stageReached,
    })
    .from(duel)
    .where(
      and(
        eq(duel.userId, userId),
        eq(duel.packId, packId),
        eq(duel.mode, "story"),
      ),
    );
  const bySceneId = Map.groupBy(rows, (r) => r.sceneId);

  return Object.fromEntries(
    scenes.flatMap((scene) => {
      const cleared = clearedDifficulty(
        bySceneId.get(scene.id) ?? [],
        youLines(scene).length,
      );

      return cleared ? [[scene.id, cleared]] : [];
    }),
  );
}

/**
 * Story mode in a pack for the mobile app (#782), read fresh: the scenes the
 * account has cleared, and the word notes of the pack's scenes' words,
 * which WORDS shows.
 */
export async function readStory(
  userId: string,
  packId: string,
): Promise<StoryRead> {
  const scenes = await loadScenes(packId);
  const [cleared, notes] = await Promise.all([
    readStoryProgress(userId, packId, scenes),
    loadWordNotes(packId),
  ]);
  const words = new Set(scenes.flatMap(sceneWordIds));

  return {
    cleared,
    notes: Object.fromEntries([...notes].filter(([id]) => words.has(id))),
  };
}
