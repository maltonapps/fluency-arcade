import {
  BOARD_ROWS,
  type BoardRow,
  boardTopic,
  hasWords,
  linkTopic,
  openingSet,
  stepBoard,
  studyBoard,
  type StudyChoice,
  typeOpeningSet,
} from "@fluency-arcade/core/features/study/studyBoard";
import type { StudyExercise } from "@fluency-arcade/core/features/study/studyExercises";
import {
  directionOpen,
  stepValue,
  type StudyDirection,
} from "@fluency-arcade/core/features/study/studyOptions";
import type { StudySet } from "@fluency-arcade/core/features/study/studySets";
import type { StudyShelf } from "@fluency-arcade/core/features/study/studyShelf";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import { type RefObject, useEffect, useEffectEvent, useState } from "react";
import { flushSync } from "react-dom";

import { keyOwnedElsewhere } from "@/lib/keys";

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
 * with cards due), else NEW WORDS, and only DECK's own arrows change it
 * after; SIZE opens at
 * `STUDY.size` (all of LAST GAME's words from a game over); DIRECTION and
 * TYPE are remembered, TOPIC remembered per pack (#1245), LEVEL is the
 * shared difficulty. Each row steps
 * past the values it can't take now: an empty deck, a type the deck has
 * too few words for, BOTH under a drill. The ▶ cursor's row (`row`) takes
 * the keys while `keysOn` (signed in, no session open or being dealt): ↑/↓
 * move it, ←/→ step its value. `start` is the one START every path calls
 * (the button, Enter on the board or on SIZE), held back while the keys
 * are off or the deck is empty.
 * `deck` is null while the shelf is unknown (a failed read).
 */
export function useStudyBoard({
  packId,
  topics,
  shelf,
  linked,
  opening,
  keysOn,
  boardRef,
  onStart,
}: {
  packId: string;
  /** The topics the pack offers (none: no TOPIC row). */
  topics: readonly Topic[];
  shelf: StudyShelf | null;
  linked: LinkedSet | null;
  /** The deck a link asks for; null for DUE when anything is due, else NEW WORDS. */
  opening: StudySet | null;
  keysOn: boolean;
  /** The board, where keyboard focus follows the cursor. */
  boardRef: RefObject<HTMLElement | null>;
  onStart: (choice: StudyChoice) => void;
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
  // so no other row's step changes it.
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
  // Until the player steps DIRECTION, a DUE opening takes the way with
  // cards due when the remembered one has none.
  const [wayPicked, setWayPicked] = useState(false);
  const [row, setRow] = useState<BoardRow>("deck");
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
  const { choice, deck, single, open } = board;

  const pickDirection = (d: StudyDirection) => {
    setWayPicked(true);

    if (d === "both") {
      // The way shown (perhaps the one cards are due in) is the last single
      // way, where a drill later puts DIRECTION back.
      studyDirection.set(single);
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

  const step = (r: BoardRow, delta: 1 | -1) => {
    const picked = stepBoard(board, r, delta);

    switch (picked?.row) {
      case "deck":
        pickSet(picked.set);
        break;
      case "topic":
        pickTopic(picked.topic);
        break;
      case "level":
        setDifficulty(picked.difficulty);
        break;
      case "direction":
        pickDirection(picked.direction);
        break;
      case "size":
        setSize(picked.size);
        break;
      case "type":
        pickType(picked.type);
        break;
    }
  };

  /** Moves the cursor a row, past LEVEL while it's greyed, and keyboard focus with it when it is on the board. */
  const moveRow = (delta: 1 | -1) => {
    const next = stepValue(BOARD_ROWS, row, delta, open.row);
    const el = boardRef.current;

    // Committed at once: the next key, which may arrive before React renders
    // (two ↓ in one frame), reads the row it moved to, not the one before.
    flushSync(() => setRow(next));

    if (el?.contains(document.activeElement)) {
      // The row itself, not its ▸, so Enter still starts and ←/→ step it.
      el.querySelector<HTMLElement>(`[data-row="${next}"]`)?.focus();
    }
  };

  /** START, by its button or by Enter anywhere on the board: only while `keysOn` and the deck has words. */
  const start = () => {
    if (keysOn && hasWords(deck)) {
      onStart(choice);
    }
  };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (!keysOn || keyOwnedElsewhere(e)) {
      return;
    }

    const arrow = ARROWS[e.key];

    if (arrow) {
      e.preventDefault();

      if (arrow.axis === "row") {
        moveRow(arrow.delta);
      } else {
        step(row, arrow.delta);
      }
    } else if (
      e.key === "Enter" &&
      !(e.target instanceof Element && e.target.closest("button, a"))
    ) {
      e.preventDefault();
      start();
    }
  });

  useEffect(() => {
    const listen = (e: KeyboardEvent) => onKey(e);

    window.addEventListener("keydown", listen);

    return () => window.removeEventListener("keydown", listen);
  }, []);

  return {
    ...board,
    row,
    setRow,
    step,
    moveRow,
    setSize,
    pickTopic,
    start,
  };
}

/** The arrow keys: ↑/↓ move the cursor between rows, ←/→ step its value. */
const ARROWS: Partial<
  Record<string, { axis: "row" | "value"; delta: 1 | -1 }>
> = {
  ArrowUp: { axis: "row", delta: -1 },
  ArrowDown: { axis: "row", delta: 1 },
  ArrowLeft: { axis: "value", delta: -1 },
  ArrowRight: { axis: "value", delta: 1 },
};
