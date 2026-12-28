import {
  isStoryRead,
  type StoryRead,
} from "@fluency-arcade/core/features/story/storyRead";
import { storyAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { loadScenes } from "@fluency-arcade/core/packs/index";
import type { Scene } from "@fluency-arcade/core/packs/types";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";

import { api } from "@/features/account/api";

/**
 * The pack's story mode scenes, in order (none for a pack without any),
 * from the app's own bundle: they never change while it runs.
 */
export const scenesQuery = (packId: string) =>
  queryOptions({
    queryKey: ["scenes", packId],
    queryFn: (): Promise<Scene[]> => loadScenes(packId),
    // From the app itself: no connection to wait for.
    networkMode: "always",
    staleTime: Infinity,
  });

/**
 * The account's story mode in the pack (#782): the scenes it has cleared
 * and its scenes' word notes. A story game saved here reads it again
 * (`storyToSave`); one played on the web shows when a screen asks again.
 */
export const storyQuery = (packId: string) =>
  queryOptions({
    queryKey: ["story", packId],
    queryFn: async (): Promise<StoryRead> => {
      const response = await api(storyAddress(packId));
      const body: unknown = await response.json();

      if (!isStoryRead(body)) {
        throw new Error("Not a story read");
      }

      return body;
    },
  });

/** The pack's scenes; suspends until they are read. */
export const useScenes = (packId: string): Scene[] =>
  useSuspenseQuery(scenesQuery(packId)).data;
