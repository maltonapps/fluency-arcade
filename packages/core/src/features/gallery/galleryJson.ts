import { isCount, isRecord, listFromJson } from "../../lib/jsonGuards.ts";
import { TOPICS } from "../../packs/topics.ts";
import type { GalleryTopic } from "./galleryTopics.ts";

/** A topic with its words, which may be one this build doesn't know. */
const topicFromJson = (v: unknown) =>
  isRecord(v) &&
  typeof v.topic === "string" &&
  isCount(v.words) &&
  isCount(v.met) &&
  isCount(v.painted)
    ? { topic: v.topic, words: v.words, met: v.met, painted: v.painted }
    : null;

/** The gallery route's answer, without the topics this build doesn't know; null when it doesn't read. */
export function galleryFromJson(v: unknown): GalleryTopic[] | null {
  const topics = isRecord(v) ? listFromJson(v.topics, topicFromJson) : null;

  return (
    topics &&
    topics.flatMap(({ topic: id, ...words }) => {
      const topic = TOPICS.find((t) => t === id);

      return topic ? [{ topic, ...words }] : [];
    })
  );
}
