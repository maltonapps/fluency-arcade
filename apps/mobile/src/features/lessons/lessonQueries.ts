import {
  offeredLessons,
  topicCounts,
} from "@fluency-arcade/core/features/lessons/topicLessons";
import { loadPack, loadWordNotes } from "@fluency-arcade/core/packs/index";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import { queryOptions } from "@tanstack/react-query";

/** The pack's topics and how many word lessons each has, for the topics screen. Cutting every topic takes a while, and never changes while the app runs, so it is done once. */
export const topicCountsQuery = (packId: string) =>
  queryOptions({
    queryKey: ["topicCounts", packId],
    queryFn: async () => topicCounts(await loadPack(packId)),
    // From the app itself: no connection to wait for.
    networkMode: "always",
    staleTime: Infinity,
    gcTime: Infinity,
  });

/** A topic's word lessons, with the pack's word notes; no lessons for a topic the pack doesn't offer. */
export const topicLessonsQuery = (packId: string, topic: Topic) =>
  queryOptions({
    queryKey: ["topicLessons", packId, topic],
    queryFn: async () => {
      const [pack, notes] = await Promise.all([
        loadPack(packId),
        loadWordNotes(packId),
      ]);

      return { lessons: offeredLessons(pack, topic), notes };
    },
    // From the app itself: no connection to wait for.
    networkMode: "always",
    staleTime: Infinity,
  });
