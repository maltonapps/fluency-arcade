import type { StudyCard } from "@fluency-arcade/core/features/study/flashcards";
import type {
  StudyDeck,
  StudyExercise,
} from "@fluency-arcade/core/features/study/studyExercises";
import type { StudyDirection } from "@fluency-arcade/core/features/study/studyOptions";
import type { StudySet } from "@fluency-arcade/core/features/study/studySets";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import { loadStudyDeal } from "@/server/reads";

import { duelsSent } from "../duel/history";

/**
 * The deck a link opens study mode on: a story mode scene's (its STUDY
 * step, `?scene=`), first on DECK, or a game over's missed items (STUDY
 * MISSED, `?missed=`, #925), LAST GAME's in place of the shelf's (#1090),
 * or WEAK SPOTS' MIXED UP or RIGHT BUT SLOW (`?deck=mixed`, `?deck=slow`,
 * #1212), whose words the deal works out again.
 * `name` is the set's name (the scene's, or where the words were missed),
 * `deck` what it deals as each exercise, and `href` the address that opens
 * it, where a drill's BACK returns.
 */
export type LinkedSet = {
  name: string;
  deck: StudyDeck;
  href: `/study/session?${string}`;
} & (
  | { set: "scene"; id: string }
  | { set: "missed"; itemIds: readonly string[] }
  | { set: "mixed" | "slow" }
);

/** A session dealt: its study set (and the linked deck it is, if any), its topic (none: ALL), direction and size, the pack's words and its cards. */
export type StudyRun = {
  set: StudySet;
  topic: Topic | undefined;
  linked: LinkedSet | null;
  direction: StudyDirection;
  size: number;
  pack: LanguagePack;
  cards: StudyCard[];
};

/**
 * A session's cards from the server and the pack's words, once any session
 * still being sent is in, so a card just rated isn't dealt again. Undefined
 * when either failed (offline, signed out elsewhere). The `try` is here, not
 * in the screen: the React Compiler skips a component with one.
 */
export async function dealOrOffline(
  packId: string,
  set: StudySet,
  topic: Topic | undefined,
  direction: StudyDirection,
  difficulty: Difficulty,
  /** The linked deck, when `set` is its set. */
  linked: LinkedSet | null,
  exercise: StudyExercise,
  size: number,
): Promise<StudyRun | undefined> {
  try {
    await duelsSent();

    const [cards, pack] = await Promise.all([
      loadStudyDeal({
        packId,
        set,
        ...(topic && { topic }),
        direction,
        difficulty,
        exercise,
        size,
        ...(linked?.set === "scene" && { sceneId: linked.id }),
        ...(linked?.set === "missed" && { missedIds: linked.itemIds }),
      }),
      loadPack(packId),
    ]);

    return cards
      ? { set, topic, linked, direction, size, pack, cards }
      : undefined;
  } catch {
    return undefined;
  }
}
