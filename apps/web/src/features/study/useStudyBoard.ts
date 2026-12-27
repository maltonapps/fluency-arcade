import {
  boardTopic,
  linkTopic,
  openingSet,
  studyBoard,
  typeOpeningSet,
} from "@fluency-arcade/core/features/study/studyBoard";
import type { StudyExercise } from "@fluency-arcade/core/features/study/studyExercises";
import {
  directionOpen,
  type StudyDirection,
} from "@fluency-arcade/core/features/study/studyOptions";
import type { StudySet } from "@fluency-arcade/core/features/study/studySets";
import type { StudyShelf } from "@fluency-arcade/core/features/study/studyShelf";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import { useState } from "react";

import { useSoloSettings } from "../arcade/soloSettings";
import { studyBoth, studyTopic, studyType } from "./studyChoices";
import type { LinkedSet } from "./studyDealing";
import { studyDirection } from "./studyDirection";
import { useAskedChoices } from "./useAskedChoices";

/** Saves TYPE, and puts DIRECTION off BOTH for a drill, which BOTH can't take. */
function pickType(e: StudyExercise) {
  studyType.set(e);

  if (!directionOpen("both", e)) {
    studyBoth.set("one");
  }
}

/**
 * The options board's choices (#1090): DECK opens on the deck a link asks
 * for, else DUE when anything is due either way (DIRECTION then on a way
 * with cards due), else NEW WORDS, and only DECK's own list changes it
 * after; SIZE opens at `STUDY.size` (all of LAST GAME's words from a game
 * over); DIRECTION and TYPE are remembered, TOPIC remembered per pack
 * (#1245), LEVEL is the shared difficulty. Each row lists the values it can
 * take, greying those it can't take now (`choices`): an empty deck, a type
 * the deck has too few words for, BOTH under a drill.
 * `deck` is null while the shelf is unknown (a failed read).
 */
export function useStudyBoard({
  packId,
  topics,
  shelf,
  linked,
  opening,
}: {
  packId: string;
  /** The topics the pack offers (none: no TOPIC row). */
  topics: readonly Topic[];
  shelf: StudyShelf | null;
  linked: LinkedSet | null;
  /** The deck a link asks for; null for DUE when anything is due, else NEW WORDS. */
  opening: StudySet | null;
}) {
  const remembered = studyDirection.useValue();
  const both = studyBoth.useValue();
  const storedType = studyType.useValue();
  const topicSetting = studyTopic(packId);
  const rememberedTopic = topicSetting.useValue();
  const { difficulty, setDifficulty } = useSoloSettings();
  const asked = useAskedChoices(topics, {
    type: pickType,
    topic: topicSetting.set,
  });
  // The deck a link asks for opens on ALL for the visit (`linkTopic`).
  const visitTopic = linkTopic(opening !== null, asked.topic);
  // Fixed as the screen opens, from the shelf, the topic and a link's TYPE,
  // so no other row's pick changes it.
  const [{ openedOn, openedTopic }] = useState(() => {
    const openTopic = asked.topic ?? visitTopic ?? rememberedTopic;
    const topic = boardTopic(topics, openTopic);
    const opened = openingSet(opening, shelf, topic && { topic, difficulty });

    return {
      openedTopic: openTopic,
      openedOn: asked.type
        ? typeOpeningSet(opened, asked.type, {
            shelf,
            link: linked,
            direction: remembered,
            difficulty,
            topic,
          })
        : opened,
    };
  });
  // This visit's DECK, SIZE as moved (null until it is) and its own topic
  // until TOPIC is picked (null: the remembered one).
  const [visit, setVisit] = useState<{
    set: StudySet;
    chosenSize: number | null;
    topic: "all" | null;
  }>({ set: openedOn, chosenSize: null, topic: visitTopic });
  const { set, chosenSize } = visit;
  // A link's topic shows from the first render, before it is saved.
  const storedTopic = asked.topic ?? visit.topic ?? rememberedTopic;
  // Until the player picks DIRECTION, a DUE opening takes the way with
  // cards due when the remembered one has none.
  const [wayPicked, setWayPicked] = useState(false);
  const board = studyBoard({
    shelf,
    link: linked,
    set,
    openedOn,
    wayPicked,
    remembered,
    both: both === "both",
    storedType,
    chosenSize,
    difficulty,
    topics,
    storedTopic,
    openedTopic,
  });

  const pickDirection = (d: StudyDirection) => {
    setWayPicked(true);

    if (d === "both") {
      // The way shown (perhaps the one cards are due in) is the last single
      // way, where a drill later puts DIRECTION back.
      studyDirection.set(board.single);
      studyType.set("flashcards");
      studyBoth.set("both");
    } else {
      studyDirection.set(d);
      studyBoth.set("one");
    }
  };

  const pickSet = (s: StudySet) => {
    setVisit((v) => ({ ...v, set: s, chosenSize: null }));
  };

  const setSize = (n: number) => {
    setVisit((v) => ({ ...v, chosenSize: n }));
  };

  /** TOPIC narrows the deck, so SIZE opens again on the narrowed count; picked, it is remembered and the visit follows it. */
  const pickTopic = (topic: Topic | "all") => {
    topicSetting.set(topic);
    setVisit((v) => ({ ...v, chosenSize: null, topic: null }));
  };

  return {
    ...board,
    pickSet,
    pickTopic,
    pickDirection,
    pickType,
    setDifficulty,
    setSize,
  };
}
