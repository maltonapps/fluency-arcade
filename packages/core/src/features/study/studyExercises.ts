/**
 * Study exercises (#786): the ways a study deck can be studied. Flashcards
 * is study mode's own session; the others are drills, played as that
 * minigame's practice duel on the words the deck deals. The word drills
 * (#1394) deal from the deck's words, never its phrases, and the sentence
 * drills (#882) from its words that have a sentence.
 */
import { PRACTICE_MIN_MISSED } from "../../config/game.ts";
import { gapsByItem } from "../../game/minigames/gap-guard/gapGuardRounds.ts";
import { sentencesByItem } from "../../game/minigames/sentence-building/sentenceBuildingRounds.ts";
import { HAS_CONTENT } from "../../game/minigames/shared/content.ts";
import {
  type MinigameId,
  promptKindFor,
} from "../../game/minigames/shared/ids.ts";
import {
  inTopic,
  offeredTopics,
} from "../../game/minigames/shared/topicWords.ts";
import type { Direction, PromptKind } from "../../game/types.ts";
import { askableGaps, askableWords } from "../../packs/index.ts";
import type { Topic } from "../../packs/topics.ts";
import type { LanguagePack } from "../../packs/types.ts";

/** Every study exercise, in the exercise list's order. */
export const STUDY_EXERCISES = [
  "flashcards",
  "word-strike",
  "multiple-choice",
  "matching-pairs",
  "gap-guard",
  "sentence-building",
] as const satisfies readonly ("flashcards" | MinigameId)[];
export type StudyExercise = (typeof STUDY_EXERCISES)[number];

/** The drills that ask a word through one of its gap sentences, so deal only words that have one. */
export const SENTENCE_DRILLS = [
  "gap-guard",
  "sentence-building",
] as const satisfies readonly StudyExercise[];

type SentenceDrill = (typeof SENTENCE_DRILLS)[number];

const isSentenceDrill = (e: StudyExercise): e is SentenceDrill =>
  SENTENCE_DRILLS.some((d) => d === e);

/** The items a sentence drill can ask, by the same test as its practice duel. */
const sentenceItems = (
  drill: SentenceDrill,
  pack: LanguagePack,
): ReadonlyMap<string, unknown> =>
  drill === "gap-guard" ? gapsByItem(askableGaps(pack)) : sentencesByItem(pack);

/** The words a word drill can ask, as its practice duel does (`practiceWords`): no phrase, and none retired. */
const wordIds = (pack: LanguagePack): ReadonlySet<string> =>
  new Set(askableWords(pack).map((w) => w.id));

/** How many of a deck's words each sentence drill can ask; a drill the pack has no content for has no count, and is left out of the list. */
export type SentenceCounts = Partial<Record<SentenceDrill, number>>;

/** What a deck deals as a word drill: how many words it can ask, and the first of them. */
export type WordDrills = { words: number; first?: string };

/** How many items a deck deals: as Flashcards (`words`, phrases included), as a word drill, and as each sentence drill. */
export type DeckWords = {
  words: number;
  wordDrills: WordDrills;
  sentences: SentenceCounts;
};

/** How many of `itemIds` each sentence drill the pack has content for can ask. */
export function sentenceCounts(
  pack: LanguagePack,
  itemIds: readonly string[],
): SentenceCounts {
  const counts: SentenceCounts = {};

  for (const drill of SENTENCE_DRILLS) {
    if (HAS_CONTENT[drill](pack)) {
      const items = sentenceItems(drill, pack);

      counts[drill] = itemIds.filter((id) => items.has(id)).length;
    }
  }

  return counts;
}

/** A deck's first card as Flashcards (`words`) and each sentence drill deal it; left out when it deals none. A word drill's is in `wordDrills`: an installed app refuses a key it doesn't know here. */
type DeckFirst = Partial<Record<"words" | SentenceDrill, string>>;

/** A deck's counts as each exercise, and the first card each deals, which the session panel previews. */
export type DeckCounts = DeckWords & { first: DeckFirst };

/**
 * A study screen's deck (#1090): its counts, and the same for its words in
 * each topic the pack offers (#1245), which TOPIC narrows it to; a topic
 * left out is one the pack doesn't offer.
 */
export type StudyDeck = DeckCounts & {
  topics: Partial<Record<Topic, DeckCounts>>;
};

/** A deck of `itemIds`, in the order its deal takes them. */
export function studyDeckOf(
  pack: LanguagePack,
  itemIds: readonly string[],
): StudyDeck {
  const drills = SENTENCE_DRILLS.filter((d) => HAS_CONTENT[d](pack)).map(
    (d) => [d, sentenceItems(d, pack)] as const,
  );
  const askable = wordIds(pack);
  const countsOf = (ids: readonly string[]): DeckCounts => {
    const words = ids.filter((id) => askable.has(id));
    const firstWord = words.at(0);
    const sentences: SentenceCounts = {};
    const first: DeckFirst = {};
    const word = ids.at(0);

    if (word !== undefined) {
      first.words = word;
    }

    for (const [drill, items] of drills) {
      const asked = ids.filter((id) => items.has(id));
      const id = asked.at(0);

      sentences[drill] = asked.length;

      if (id !== undefined) {
        first[drill] = id;
      }
    }

    return {
      words: ids.length,
      wordDrills: {
        words: words.length,
        ...(firstWord !== undefined && { first: firstWord }),
      },
      sentences,
      first,
    };
  };
  const topics: StudyDeck["topics"] = {};

  for (const topic of offeredTopics(pack, "words")) {
    topics[topic] = countsOf(inTopic(pack, topic, itemIds));
  }

  return { ...countsOf(itemIds), topics };
}

/** The first card a deck deals as this exercise; undefined for none. */
export const exerciseFirst = (
  exercise: StudyExercise,
  deck: DeckCounts,
): string | undefined =>
  exercise === "flashcards"
    ? deck.first.words
    : isSentenceDrill(exercise)
      ? deck.first[exercise]
      : deck.wordDrills.first;

/**
 * The ids a deck deals as this exercise, from its candidates in their
 * order: a drill keeps the ones it can ask before the session's `size`
 * cuts them; Flashcards deals them all.
 */
export function exerciseDeal(
  exercise: StudyExercise,
  pack: LanguagePack,
  itemIds: readonly string[],
  size = Infinity,
): string[] {
  if (exercise === "flashcards") {
    return itemIds.slice(0, size);
  }

  const items = isSentenceDrill(exercise)
    ? sentenceItems(exercise, pack)
    : wordIds(pack);

  return itemIds.filter((id) => items.has(id)).slice(0, size);
}

/** The exercises a deck's list shows: all of them while the deck isn't known (null), else none of the sentence drills the pack has no content for. */
export const shownExercises = (deck: DeckWords | null): StudyExercise[] =>
  STUDY_EXERCISES.filter(
    (e) => deck === null || !isSentenceDrill(e) || e in deck.sentences,
  );

/** How many words a deck deals as this exercise; null while the deck isn't known. */
export const exerciseWords = (
  exercise: StudyExercise,
  deck: DeckWords | null,
): number | null =>
  deck === null
    ? null
    : exercise === "flashcards"
      ? deck.words
      : isSentenceDrill(exercise)
        ? (deck.sentences[exercise] ?? 0)
        : deck.wordDrills.words;

/**
 * The practice duel a drill plays on a deck's dealt words: its way (Word
 * Strike's prompt kind in the study direction, or the minigame) and the
 * words it can ask, in the order dealt. Null for Flashcards, and for a
 * drill that can ask fewer than `PRACTICE_MIN_MISSED` of them: STUDY then
 * deals Flashcards.
 */
export function drillPractice(
  exercise: StudyExercise,
  pack: LanguagePack,
  itemIds: readonly string[],
  direction: Direction,
): { kind: PromptKind | MinigameId; itemIds: string[] } | null {
  if (exercise === "flashcards") {
    return null;
  }

  const asked = exerciseDeal(exercise, pack, itemIds);

  if (asked.length < PRACTICE_MIN_MISSED) {
    return null;
  }

  return {
    kind:
      exercise === "word-strike"
        ? promptKindFor(exercise, direction)
        : exercise,
    itemIds: asked,
  };
}

/**
 * Whether a deck dealing `words` words can be studied as this exercise: a
 * drill needs `PRACTICE_MIN_MISSED` (null: the shelf didn't load, so the
 * deal decides).
 */
export const exerciseOpen = (
  exercise: StudyExercise,
  words: number | null,
): boolean =>
  exercise === "flashcards" || words === null || words >= PRACTICE_MIN_MISSED;

/** The exercise STUDY plays: the deck's chosen one, or Flashcards while it is closed. */
export const playedExercise = (
  chosen: StudyExercise,
  deck: DeckWords | null,
): StudyExercise =>
  exerciseOpen(chosen, exerciseWords(chosen, deck)) ? chosen : "flashcards";
