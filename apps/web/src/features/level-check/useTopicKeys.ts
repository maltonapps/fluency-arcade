import type { Topic } from "@fluency-arcade/core/packs/topics";
import { useEffect, useEffectEvent } from "react";

import {
  keyOwnedElsewhere,
  numberKey,
} from "@fluency-arcade/web-ui/lib/keys.ts";
import { useEscape } from "@fluency-arcade/web-ui/lib/useEscape.ts";

/**
 * Whether Enter belongs to the focused control (SKIP, CHECK, a retake's
 * BACK), which then does its own thing; on a topic tile (in the group
 * marked `data-topic-tiles`) or nothing it is CHECK.
 */
const enterOwnedElsewhere = (e: KeyboardEvent) =>
  e.target instanceof Element &&
  e.target.closest("a, button") !== null &&
  e.target.closest("[data-topic-tiles]") === null;

/**
 * TOPICS YOU KNOW?'s keys (#996): number keys pick the offered topics' tiles
 * (those `canPick` allows; 0 is the tenth), Enter is CHECK and Escape is SKIP.
 */
export function useTopicKeys(
  offered: readonly Topic[],
  canPick: (topic: Topic) => boolean,
  onPick: (topic: Topic) => void,
  onCheck: () => void,
  onSkip: () => void,
) {
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (keyOwnedElsewhere(e)) {
      return;
    }

    const n = numberKey(e, offered.length);
    const topic = n === undefined ? undefined : offered.at(n - 1);

    if (topic && canPick(topic)) {
      onPick(topic);
    } else if (e.key === "Enter" && !e.repeat && !enterOwnedElsewhere(e)) {
      // Enter on a focused tile is CHECK too, not a tap.
      e.preventDefault();
      onCheck();
    }
  });

  useEffect(() => {
    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Before a retake's BACK, which also listens for Escape.
  useEscape(onSkip, { inner: true });
}
