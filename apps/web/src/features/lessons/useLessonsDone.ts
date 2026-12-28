import {
  joinLessons,
  type LessonsDone,
  parseLessonsDone,
} from "@fluency-arcade/core/features/lessons/lessonsDone";
import { useSyncExternalStore } from "react";

import { useScreenAccount } from "@/components/ScreenAccount";

import { readDoneHere, subscribeHeld } from "./heldLessons";

/** The server has no browser storage: undefined, told apart from a browser with no lessons. */
const notKnown = () => undefined;

/**
 * The done lessons in a pack: `kept`, the account's as the page read them
 * (none for a guest), joined with those this browser holds for this player or
 * has just sent. `known` is false on the server and while the page hydrates, when
 * `done` is only the account's.
 */
export function useLessonsDone(
  packId: string,
  kept: LessonsDone = {},
): { done: LessonsDone; known: boolean } {
  const account = useScreenAccount().user?.id ?? null;
  const here = useSyncExternalStore(
    subscribeHeld,
    () => readDoneHere(account, packId),
    notKnown,
  );

  return {
    done: joinLessons(kept, parseLessonsDone(here ?? null)),
    known: here !== undefined,
  };
}
