import {
  STUDY_EXERCISES,
  type StudyExercise,
} from "@fluency-arcade/core/features/study/studyExercises";
import type { Direction } from "@fluency-arcade/core/game/types";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useEffectEvent } from "react";

import { askedParam } from "@/lib/askedParam";

/** The choices a link can ask the options board for. */
type Asked = {
  type: StudyExercise | null;
  topic: Topic | null;
  direction: Direction | null;
  both: "both" | null;
};

const DIRECTIONS = ["toTarget", "toBase"] as const satisfies Direction[];

const BOTH = ["both"] as const;

/**
 * A link's `type` param (TRIPS YOU UP's gap sentences, #1211, as the web's
 * `?type=`), `topic` (WEAKEST TOPIC's STUDY, #1245), and `direction` and
 * `both` (the website's Wordbook's PRACTISE, #1549): the choices it asks
 * for, known from the first render so DECK can open on a
 * deck that plays them; null for none, an unknown one or a topic the pack
 * doesn't offer (`topics`). `pick` saves each one asked, then the params
 * leave the route, so coming back doesn't undo a choice made later; an
 * unknown one is dropped unsaved.
 */
export function useAskedChoices(
  topics: readonly Topic[],
  pick: {
    type: (e: StudyExercise) => void;
    topic: (t: Topic) => void;
    direction: (d: Direction) => void;
    both: (b: "both") => void;
  },
): Asked {
  const router = useRouter();
  const params = useLocalSearchParams<{
    type?: string | string[];
    topic?: string | string[];
    direction?: string | string[];
    both?: string | string[];
  }>();
  const asked: Asked = {
    type: askedParam(STUDY_EXERCISES, params.type) ?? null,
    topic: askedParam(topics, params.topic) ?? null,
    direction: askedParam(DIRECTIONS, params.direction) ?? null,
    both: askedParam(BOTH, params.both) ?? null,
  };
  const take = useEffectEvent(() => {
    if (asked.type) {
      pick.type(asked.type);
    }

    if (asked.topic) {
      pick.topic(asked.topic);
    }

    if (asked.direction) {
      pick.direction(asked.direction);
    }

    if (asked.both) {
      pick.both(asked.both);
    }

    router.setParams({
      type: undefined,
      topic: undefined,
      direction: undefined,
      both: undefined,
    });
  });

  const { type, topic, direction, both } = params;

  useEffect(() => {
    if ([type, topic, direction, both].some((p) => p !== undefined)) {
      take();
    }
  }, [type, topic, direction, both]);

  return asked;
}
