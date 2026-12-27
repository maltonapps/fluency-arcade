import {
  DIFFICULTIES,
  DIRECTIONS,
  HISTORY_LIMITS,
  STUDY,
} from "@fluency-arcade/core/config/game";
import { sceneWordIds } from "@fluency-arcade/core/features/story/scenes";
import type { StudyCard } from "@fluency-arcade/core/features/study/flashcards";
import {
  cardDirections,
  firstThenShuffled,
} from "@fluency-arcade/core/features/study/studyDeal";
import {
  exerciseDeal,
  STUDY_EXERCISES,
} from "@fluency-arcade/core/features/study/studyExercises";
import { STUDY_DIRECTIONS } from "@fluency-arcade/core/features/study/studyOptions";
import {
  justMetStudyIds,
  lastGameStudyIds,
  learningStudyIds,
  missedStudyIds,
  newWordIds,
  solidStudyIds,
  STUDY_SETS,
  troubleStudyIds,
} from "@fluency-arcade/core/features/study/studySets";
import {
  cardAnswerOf,
  type DueCard,
  dueCards,
  dueIdsOf,
} from "@fluency-arcade/core/game/fsrs/dueCards";
import { inTopic } from "@fluency-arcade/core/game/minigames/shared/topicWords";
import {
  isPackId,
  loadPack,
  loadScenes,
  loadWordNotes,
} from "@fluency-arcade/core/packs/index";
import { TOPICS } from "@fluency-arcade/core/packs/topics";
import { z } from "zod";

import { readAnsweredIds } from "./data/answered";
import { readAnswerRows } from "./data/due";
import { readFocusDeck } from "./data/focusDeck";
import { readLastGame } from "./data/lastGame";

import "server-only";

const dealSchema = z
  .strictObject({
    packId: z.string().refine(isPackId),
    set: z.enum(STUDY_SETS),
    /** TOPIC (#1245): the set narrowed to the topic's words; left out, ALL (and by an app build from before it). */
    topic: z.enum(TOPICS).optional(),
    /** BOTH (#1090) asks each card one way or the other, in Flashcards only. */
    direction: z.enum(STUDY_DIRECTIONS),
    difficulty: z.enum(DIFFICULTIES),
    /** SCENE's scene. */
    sceneId: z.string().max(64).optional(),
    /** MISSED's items, from a game over's STUDY MISSED; left out, LAST GAME's (#1090). */
    missedIds: z.array(z.string().max(64)).max(STUDY.missedMax).optional(),
    /** The exercise STUDY plays; Flashcards when left out. A drill deals only the words it can ask (#882, #1394). */
    exercise: z.enum(STUDY_EXERCISES).optional(),
    /** The study screen's SIZE (#1090, the mobile app's since #1094); left out by an app build from before #1094, each set's own session size, so installed builds keep dealing. */
    size: z.int().min(1).max(HISTORY_LIMITS.maxRounds).optional(),
  })
  .refine(
    (d) =>
      d.direction !== "both" ||
      d.exercise === undefined ||
      d.exercise === "flashcards",
  );

type Deal = z.infer<typeof dealSchema>;

/** The ids a study set deals as its exercise, in its order (shuffled, its first kept first), before the session's size cuts them. Null for a scene the pack doesn't have. */
async function setIds(
  userId: string,
  deal: Deal,
  rows: Awaited<ReturnType<typeof readAnswerRows>>,
  due: readonly DueCard[],
): Promise<string[] | null> {
  const { packId, set, topic, direction, difficulty, sceneId, missedIds } =
    deal;
  const pack = await loadPack(packId);
  // Narrowed before a shuffled set's first card is kept first, so the card
  // the study screen previews is the one dealt first.
  const dealOf = (ids: readonly string[]) =>
    exerciseDeal(
      deal.exercise ?? "flashcards",
      pack,
      topic ? inTopic(pack, topic, ids) : ids,
    );

  switch (set) {
    case "due":
      return dealOf(
        dueIdsOf(due, direction === "both" ? DIRECTIONS : [direction]),
      );

    case "new":
      return firstThenShuffled(
        dealOf(
          newWordIds(pack, await readAnsweredIds(userId, packId), difficulty),
        ),
      );

    case "trouble":
      return dealOf(troubleStudyIds(pack, rows));

    case "learning":
      return dealOf(learningStudyIds(pack, rows, new Date()));

    case "justMet":
      return dealOf(justMetStudyIds(pack, rows, new Date()));

    case "solid":
      return dealOf(solidStudyIds(pack, rows, new Date()));

    case "scene": {
      const scene = (await loadScenes(packId)).find((x) => x.id === sceneId);

      return scene ? firstThenShuffled(dealOf(sceneWordIds(scene))) : null;
    }

    case "missed": {
      const last = missedIds ? null : await readLastGame(userId, packId);

      return firstThenShuffled(
        dealOf(
          missedIds
            ? missedStudyIds(pack, missedIds)
            : last
              ? lastGameStudyIds(pack, last)
              : [],
        ),
      );
    }

    case "mixed":
    case "slow":
      return dealOf(await readFocusDeck(userId, packId, set));

    default: {
      const unhandled: never = set;

      throw new Error(`Unknown study set ${String(unhandled)}`);
    }
  }
}

/** Each set's session size when the deal names none (an app build from before #1094): DUE and the Wordbook's decks `STUDY.dueSession`, NEW WORDS `STUDY.newSession`, a scene, MISSED and FOCUS TODAY's decks all of theirs. */
const SET_SIZES = {
  due: STUDY.dueSession,
  new: STUDY.newSession,
  trouble: STUDY.dueSession,
  learning: STUDY.dueSession,
  justMet: STUDY.dueSession,
  solid: STUDY.dueSession,
  scene: Infinity,
  missed: Infinity,
  mixed: Infinity,
  slow: Infinity,
} as const satisfies Record<Deal["set"], number>;

/**
 * A session's cards from one study set (#764): DUE deals its due cards in
 * the direction's prompt kind (in either under BOTH, #1090), most at risk
 * first; NEW WORDS deals never-answered words of the difficulty, shuffled;
 * TROUBLE WORDS deals the worst trouble words and LEARNING the soonest due
 * LEARNING items, JUST MET (the NEW label's) and SOLID the most recently
 * answered of theirs, in either direction; SCENE deals a scene's words and
 * MISSED the missed words it is handed (or, with none, LAST GAME's), the
 * pack has, shuffled; MIXED UP and RIGHT BUT SLOW (#1212) deal FOCUS
 * TODAY's mixed-up or slow words, worst first. A shuffled set keeps its first card first, the one
 * the study screen previews. Each deals the session's `size` (#1090), or
 * its own size (`SET_SIZES`). A drill deals the same way from the set's
 * words it can ask (#882, #1394), and with a topic
 * (#1245) every set deals only its words in that topic. Under BOTH each card
 * is asked in the direction it is most at risk in when due, else a random
 * one. Null for a request that doesn't read.
 */
export async function readStudyDeal(
  userId: string,
  input: unknown,
): Promise<StudyCard[] | null> {
  const parsed = dealSchema.safeParse(input);

  if (!parsed.success) {
    return null;
  }

  const { packId, set, direction, size } = parsed.data;
  const [rows, notes] = await Promise.all([
    readAnswerRows(userId, packId),
    loadWordNotes(packId),
  ]);
  const due = dueCards(rows, new Date());
  const ids = await setIds(userId, parsed.data, rows, due);

  if (!ids) {
    return null;
  }

  const dealt = ids.slice(0, size ?? SET_SIZES[set]);
  const directions = cardDirections(dealt, direction, due);
  const byCard = Map.groupBy(rows, (r) => `${r.itemId}:${r.promptKind}`);

  return dealt.flatMap((itemId) => {
    const way = directions.get(itemId);

    return way
      ? [
          {
            itemId,
            direction: way,
            answers: (byCard.get(`${itemId}:${way}`) ?? []).map(cardAnswerOf),
            note: notes.get(itemId) ?? null,
          },
        ]
      : [];
  });
}
