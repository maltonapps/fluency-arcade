import type { Topic } from "@fluency-arcade/core/packs/topics";
import { useFocusEffect, useRouter } from "expo-router";

import { useInFlight } from "@/lib/useInFlight";

/** Opens study mode on a topic, one push a press: a double tap, or two frames' STUDY, would open it twice. */
export function useStudyTopic() {
  const router = useRouter();
  const opening = useInFlight<Topic>();

  // Back on the gallery, STUDY opens study mode again.
  useFocusEffect(opening.stop);

  return (topic: Topic) => {
    if (opening.start(topic)) {
      router.push({ pathname: "/study/session", params: { topic } });
    }
  };
}
