import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
import { premiumHref } from "@fluency-arcade/core/features/premium/premiumBack";
import {
  isPremiumLocked,
  shownScenes,
} from "@fluency-arcade/core/features/story/sceneList";
import type { StoryProgress } from "@fluency-arcade/core/features/story/storyRead";
import { loadScenes } from "@fluency-arcade/core/packs/index";
import type { Scene } from "@fluency-arcade/core/packs/types";
import {
  premiumOnSale,
  readPremium,
} from "@fluency-arcade/server/features/premium/data/premium";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";

import { getCurrentUser } from "../../../../server/data/user";
import { readChosenPack } from "../../../language/server/chosenPack";
import { loadStoryProgress } from "./storyProgressPage";

import "server-only";

/** Story mode as the chosen pack and the account have it (#594). */
export type StoryData = {
  packId: string;
  /** The pack's scenes, in order, without its premium stories while premium isn't on sale (#1471); none for a pack without story mode. */
  scenes: Scene[];
  /** The scenes the account has cleared; null for a guest, who keeps none (ADR 0008). */
  progress: StoryProgress | null;
  /** Whether the account has premium, which opens the premium stories. False too where there are none to open. */
  hasPremium: boolean;
};

/**
 * Whether the account can open premium stories. Premium is read by the clock
 * and never cached (ADR 0040), so it waits for a real visit: a prefetch stops
 * at the skeleton.
 */
async function loadHasPremium(userId: string): Promise<boolean> {
  await connection();

  return (await readPremium(userId)).premium;
}

/** The chosen pack's scenes, the account's cleared ones and, for a pack with premium stories, whether it has premium. */
export async function loadStory(): Promise<StoryData> {
  const [chosen, user] = await Promise.all([
    readChosenPack(),
    getCurrentUser(),
  ]);
  const packId = shownPackId(chosen);
  const scenes = shownScenes(await loadScenes(packId), premiumOnSale());
  const [progress, hasPremium] = await Promise.all([
    user ? loadStoryProgress(user.id, packId, scenes) : null,
    user && scenes.some((s) => s.premium) ? loadHasPremium(user.id) : false,
  ]);

  return { packId, scenes, progress, hasPremium };
}

/**
 * Story mode for a page of one scene: a 404 for a pack without story mode
 * or a scene it doesn't show, back to the scene list for a guest on any
 * scene but the first, which only accounts play (ADR 0008), and the premium
 * screen for a free account on a premium story, its BACK to the list (#1471).
 */
export async function loadScene(
  sceneId: string,
): Promise<StoryData & { scene: Scene; number: number }> {
  const story = await loadStory();
  const index = story.scenes.findIndex((s) => s.id === sceneId);
  const scene = story.scenes.at(index);

  if (index < 0 || !scene) {
    notFound();
  }

  if (story.progress === null && index > 0) {
    redirect("/story");
  }

  if (isPremiumLocked(scene, story.hasPremium)) {
    redirect(premiumHref("/story"));
  }

  return { ...story, scene, number: index + 1 };
}
