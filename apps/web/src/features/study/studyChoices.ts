import { SETTING_KEYS } from "@fluency-arcade/core/config/game";
import { studyTopicKey } from "@fluency-arcade/core/features/study/studyBoard";
import {
  STUDY_EXERCISES,
  type StudyExercise,
} from "@fluency-arcade/core/features/study/studyExercises";
import { listPacks } from "@fluency-arcade/core/packs/index";
import { type Topic, TOPICS } from "@fluency-arcade/core/packs/topics";

import { storedSetting } from "@fluency-arcade/web-ui/lib/storedSetting.ts";

/** The study screen's TYPE (#1090), remembered in this browser (ADR 0011) for every deck, starting as Flashcards. */
export const studyType = storedSetting<StudyExercise>(
  SETTING_KEYS.studyType,
  STUDY_EXERCISES,
  "flashcards",
);

/** Whether DIRECTION is on BOTH (#1090), remembered like TYPE; off, it is `studyDirection`, the last single direction. */
export const studyBoth = storedSetting<"one" | "both">(
  SETTING_KEYS.studyBoth,
  ["one", "both"],
  "one",
);

/** Each pack's TOPIC on the study screen (#1245), remembered in this browser like TYPE, starting on ALL; a topic the pack doesn't offer plays ALL (`studyBoard`). */
const STUDY_TOPICS: Partial<
  Record<string, ReturnType<typeof storedSetting<"all" | Topic>>>
> = Object.fromEntries(
  listPacks().map((p) => [
    p.id,
    storedSetting(studyTopicKey(p.id), ["all", ...TOPICS], "all"),
  ]),
);

/** The pack's study TOPIC. */
export const studyTopic = (packId: string) => {
  const setting = STUDY_TOPICS[packId];

  if (!setting) {
    throw new Error(`Unknown language pack: ${packId}`);
  }

  return setting;
};
