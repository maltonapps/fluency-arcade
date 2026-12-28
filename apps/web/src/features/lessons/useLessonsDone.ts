import {
  joinLessons,
  type LessonsDone,
  parseLessonsDone,
} from "@fluency-arcade/core/features/lessons/lessonsDone";
import { useSyncExternalStore } from "react";

import { useScreenAccount } from "@/components/ScreenAccount";

import { readHeld, readSent, subscribeHeld } from "./heldLessons";

/** The server has no browser storage: undefined, told apart from a browser that holds none (null). */
const notKnown = () => undefined;
const noneSent = () => null;

/**
 * The done lessons in a pack: `kept`, the account's as the page read them
 * (none for a guest), joined with those this browser still holds or has just
 * sent. `known` is false on the server and while the page hydrates, when
 * `done` is only the account's.
 */
export function useLessonsDone(
  packId: string,
  kept: LessonsDone = {},
): { done: LessonsDone; known: boolean } {
  const account = useScreenAccount().user?.id ?? null;
  const held = useSyncExternalStore(
    subscribeHeld,
    () => readHeld(packId),
    notKnown,
  );
  const sent = useSyncExternalStore(
    subscribeHeld,
    () => readSent(account, packId),
    noneSent,
  );
  const here = joinLessons(
    parseLessonsDone(held ?? null),
    parseLessonsDone(sent),
  );

  return { done: joinLessons(kept, here), known: held !== undefined };
}
