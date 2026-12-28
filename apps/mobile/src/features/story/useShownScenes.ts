import { shownScenes } from "@fluency-arcade/core/features/story/sceneList";

import { usePremium } from "@/features/premium/usePremium";

import { useScenes } from "./storyQueries";

/**
 * The pack's scenes the account sees, and whether it has premium, which opens
 * the premium stories (#1471). Until the server has said so, only the free
 * ones: `asking` while its first answer is on the way. Suspends until the
 * pack's scenes are read.
 */
export function useShownScenes(packId: string) {
  const scenes = useScenes(packId);
  const { data, isLoading } = usePremium();

  return {
    scenes: shownScenes(scenes, data?.onSale ?? false),
    hasPremium: data?.premium ?? false,
    asking: isLoading,
  };
}
