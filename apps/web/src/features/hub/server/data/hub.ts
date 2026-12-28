import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";
import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
import {
  coursesFor,
  getPackShell,
  loadScenes,
} from "@fluency-arcade/core/packs/index";
import { premiumOnSale } from "@fluency-arcade/server/features/premium/data/premium";
import { cacheLife } from "next/cache";

import type { CoachTip } from "@/features/coach/coachTip";

import { getCurrentUser } from "../../../../server/data/user";
import { loadHubTip } from "../../../coach/server/data/coach";
import { loadDailyStatus } from "../../../daily/server/data/dailyPage";
import { readChosenPack } from "../../../language/server/chosenPack";
import type { StoryHub } from "../../../story/StoryHubCard";
import { loadTrainingDone } from "../../../training/server/data/trainingPage";
import type { TrainingCardState } from "../../../training/TrainingCard";

import "server-only";

/** What the hub shows of the account besides its top bar. */
export type HubData = {
  /** Null for a guest, who has no streak (ADR 0008). */
  daily: DailyStatus | null;
  /** Daily training's card (#1436); null while premium isn't on sale (ADR 0040). */
  training: TrainingCardState | null;
  /** Story mode's card (#594); null for a pack without scenes. */
  story: StoryHub | null;
  tip: CoachTip;
  /** The server's clock (ms) as it rendered the hub: the daily card's countdown, and the coach's key for a new render. */
  now: number;
};

/**
 * The server's clock, read in a cache scope (a prerender for a prefetch may
 * not read the time outside one). Only hydration reads it, and a fresh page
 * load reads it again, so it may live as long as the hub's other data: a
 * shorter life would cut the browser's cache window for the whole hub (the
 * route keeps its shortest). The browser's clock takes over once the hub is up.
 */
// eslint-disable-next-line @typescript-eslint/require-await -- "use cache" needs an async function.
async function readNow(): Promise<number> {
  "use cache: private";
  cacheLife("minutes");

  return Date.now();
}

/** The hub's daily status and Stik's tip for the chosen pack, read in parallel. */
export async function loadHub(): Promise<HubData> {
  const [chosen, user] = await Promise.all([
    readChosenPack(),
    getCurrentUser(),
  ]);
  const packId = shownPackId(chosen);
  const userId = user?.id ?? null;
  const [daily, tip, now, story, trained] = await Promise.all([
    userId ? loadDailyStatus(userId, packId) : null,
    loadHubTip(userId, packId),
    readNow(),
    loadStoryHub(packId),
    userId && premiumOnSale() ? loadTrainingDone(userId, packId) : false,
  ]);

  const training = !premiumOnSale()
    ? null
    : !userId
      ? "guest"
      : trained
        ? "done"
        : "ready";

  return { daily, training, story, tip, now };
}

/** STORY's card: the voice its scenes are said in; null for a pack without scenes. */
async function loadStoryHub(packId: string): Promise<StoryHub | null> {
  const scenes = await loadScenes(packId);

  return scenes.length === 0
    ? null
    : { lang: getPackShell(packId).meta.target.code };
}

/**
 * Whether every course learned from `lang` has story mode, so the hub's
 * shell in that language draws STORY waiting: a fallback draws no card its
 * course might not show (docs/standards/loading-states.md).
 */
export async function storyInEveryCourse(lang: string): Promise<boolean> {
  "use cache";

  const scenes = await Promise.all(
    coursesFor(lang).map((p) => loadScenes(p.id)),
  );

  return scenes.every((s) => s.length > 0);
}
