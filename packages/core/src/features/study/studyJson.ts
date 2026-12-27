/**
 * The study routes' JSON as the mobile app reads it (#780): the shelf
 * (`GET /api/packs/[packId]/study`) and a session's dealt cards (`POST
 * /api/packs/[packId]/study/deal`), each checked, with times back as dates.
 * Null for anything else.
 */
import { DIFFICULTIES, DIRECTIONS } from "../../config/game.ts";
import { type CardAnswer, RATINGS } from "../../game/fsrs/cardOf.ts";
import type { Difficulty } from "../../game/types.ts";
import { TOPICS } from "../../packs/topics.ts";
import type { StudyCard } from "./flashcards.ts";
import {
  type DeckCounts,
  SENTENCE_DRILLS,
  type SentenceCounts,
  type StudyDeck,
  type WordDrills,
} from "./studyExercises.ts";
import { STUDY_DIRECTIONS, type StudyDirection } from "./studyOptions.ts";
import type { DueDeck, StudyShelf } from "./studyShelf.ts";

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);

const isDueDeck = (v: unknown): v is DueDeck =>
  isRecord(v) &&
  Array.isArray(v.due) &&
  v.due.every((id) => typeof id === "string") &&
  isCount(v.tomorrow) &&
  isCount(v.cards);

/** A deck's sentence-drill counts: only drills it knows, each a count. */
function sentenceCountsFromJson(v: unknown): SentenceCounts | null {
  if (!isRecord(v)) {
    return null;
  }

  const counts: SentenceCounts = {};

  for (const [key, n] of Object.entries(v)) {
    const drill = SENTENCE_DRILLS.find((d) => d === key);

    if (!drill || !isCount(n)) {
      return null;
    }

    counts[drill] = n;
  }

  return counts;
}

/** What a deck's first cards are kept by: Flashcards, and each sentence drill. */
const FIRST_KEYS = ["words", ...SENTENCE_DRILLS] as const;

/** A deck's first card for each exercise that deals one: only exercises it knows, each an id. */
function firstFromJson(v: unknown): StudyDeck["first"] | null {
  if (!isRecord(v)) {
    return null;
  }

  const first: StudyDeck["first"] = {};

  for (const [key, id] of Object.entries(v)) {
    const exercise = FIRST_KEYS.find((k) => k === key);

    if (!exercise || typeof id !== "string") {
      return null;
    }

    first[exercise] = id;
  }

  return first;
}

/** What a deck deals as a word drill: a count, and its first word when it has one. */
function wordDrillsFromJson(v: unknown): WordDrills | null {
  if (!isRecord(v) || !isCount(v.words)) {
    return null;
  }

  if (v.first === undefined) {
    return { words: v.words };
  }

  return typeof v.first === "string"
    ? { words: v.words, first: v.first }
    : null;
}

/** A deck's counts and first cards. A server from before the word drills' own count (#1394) deals them every item, so they take the deck's. */
function deckCountsFromJson(v: unknown): DeckCounts | null {
  if (!isRecord(v) || !isCount(v.words)) {
    return null;
  }

  const sentences = sentenceCountsFromJson(v.sentences);
  const first = firstFromJson(v.first);

  const wordDrills = wordDrillsFromJson(
    v.wordDrills === undefined
      ? { words: v.words, first: first?.words }
      : v.wordDrills,
  );

  return sentences && first && wordDrills
    ? { words: v.words, wordDrills, sentences, first }
    : null;
}

/**
 * A deck's counts in each topic (#1245), by the topics it knows; one it
 * doesn't know (from a later server) is left out, and none at all (a
 * server from before TOPIC) is no topics.
 */
function topicsFromJson(v: unknown): StudyDeck["topics"] | null {
  if (v === undefined) {
    return {};
  }

  if (!isRecord(v)) {
    return null;
  }

  const topics: StudyDeck["topics"] = {};

  for (const topic of TOPICS) {
    if (topic in v) {
      const deck = deckCountsFromJson(v[topic]);

      if (!deck) {
        return null;
      }

      topics[topic] = deck;
    }
  }

  return topics;
}

/** A deck's counts, and its counts in each topic (TROUBLE WORDS, LEARNING, JUST MET, SOLID, and the options board's DUE, NEW WORDS and LAST GAME, #1090). */
function studyDeckFromJson(v: unknown): StudyDeck | null {
  const deck = deckCountsFromJson(v);
  const topics = isRecord(v) ? topicsFromJson(v.topics) : null;

  return deck && topics ? { ...deck, topics } : null;
}

/** One deck for each of `keys`, or null when any is missing or isn't one. */
function decksFromJson<K extends string>(
  v: unknown,
  keys: readonly K[],
): Record<K, StudyDeck> | null {
  if (!isRecord(v)) {
    return null;
  }

  const decks: Partial<Record<K, StudyDeck>> = {};

  for (const key of keys) {
    const deck = studyDeckFromJson(v[key]);

    if (!deck) {
      return null;
    }

    decks[key] = deck;
  }

  return isEvery(decks, keys) ? decks : null;
}

const isEvery = <K extends string>(
  decks: Partial<Record<K, StudyDeck>>,
  keys: readonly K[],
): decks is Record<K, StudyDeck> => keys.every((k) => decks[k] !== undefined);

/** LAST GAME: null before the account's first game, else its deck. */
const lastGameFromJson = (v: unknown): StudyShelf["lastGame"] | undefined =>
  v === null ? null : (studyDeckFromJson(v) ?? undefined);

export function studyShelfFromJson(v: unknown): StudyShelf | null {
  if (
    !isRecord(v) ||
    !isRecord(v.due) ||
    !isRecord(v.newWords) ||
    !isRecord(v.dueSentences) ||
    !isRecord(v.newSentences) ||
    !isCount(v.answerMs)
  ) {
    return null;
  }

  const { toTarget, toBase } = v.due;
  const { easy, normal, hard } = v.newWords;
  const dueSentences = {
    toTarget: sentenceCountsFromJson(v.dueSentences.toTarget),
    toBase: sentenceCountsFromJson(v.dueSentences.toBase),
  };
  const newSentences = {
    easy: sentenceCountsFromJson(v.newSentences.easy),
    normal: sentenceCountsFromJson(v.newSentences.normal),
    hard: sentenceCountsFromJson(v.newSentences.hard),
  };
  const trouble = studyDeckFromJson(v.trouble);
  const learning = studyDeckFromJson(v.learning);
  const justMet = studyDeckFromJson(v.justMet);
  const solid = studyDeckFromJson(v.solid);
  const dueDecks = decksFromJson<StudyDirection>(v.dueDecks, STUDY_DIRECTIONS);
  const newDecks = decksFromJson<Difficulty>(v.newDecks, DIFFICULTIES);
  const lastGame = lastGameFromJson(v.lastGame);

  return isDueDeck(toTarget) &&
    isDueDeck(toBase) &&
    isCount(v.items) &&
    isCount(easy) &&
    isCount(normal) &&
    isCount(hard) &&
    dueSentences.toTarget &&
    dueSentences.toBase &&
    newSentences.easy &&
    newSentences.normal &&
    newSentences.hard &&
    trouble &&
    learning &&
    justMet &&
    solid &&
    dueDecks &&
    newDecks &&
    lastGame !== undefined
    ? {
        due: { toTarget, toBase },
        items: v.items,
        dueSentences: {
          toTarget: dueSentences.toTarget,
          toBase: dueSentences.toBase,
        },
        answerMs: v.answerMs,
        newWords: { easy, normal, hard },
        newSentences: {
          easy: newSentences.easy,
          normal: newSentences.normal,
          hard: newSentences.hard,
        },
        trouble,
        learning,
        justMet,
        solid,
        dueDecks,
        newDecks,
        lastGame,
      }
    : null;
}

/**
 * The linked deck the study shelf route adds when the app asks for
 * FOCUS TODAY's MIXED UP or RIGHT BUT SLOW (`?deck=mixed`, `?deck=slow`,
 * #1213); null when a server from before it sends none, or it doesn't read.
 */
export function focusDeckFromJson(v: unknown): StudyDeck | null {
  return isRecord(v) ? studyDeckFromJson(v.focusDeck) : null;
}

/** One answer of a card's, its time back as a date; a game's round has no rating (null). */
function answerFromJson(v: unknown): CardAnswer | null {
  if (
    !isRecord(v) ||
    typeof v.at !== "string" ||
    typeof v.right !== "boolean"
  ) {
    return null;
  }

  const at = new Date(v.at);
  const rating = v.rating == null ? null : RATINGS.find((r) => r === v.rating);

  return Number.isNaN(at.getTime()) || rating === undefined
    ? null
    : { at, right: v.right, rating };
}

function cardFromJson(v: unknown): StudyCard | null {
  if (
    !isRecord(v) ||
    typeof v.itemId !== "string" ||
    !Array.isArray(v.answers) ||
    (v.note !== null && typeof v.note !== "string")
  ) {
    return null;
  }

  const answers = v.answers.map(answerFromJson);
  const direction = DIRECTIONS.find((d) => d === v.direction);

  return direction && answers.every((a) => a !== null)
    ? { itemId: v.itemId, direction, answers, note: v.note }
    : null;
}

export function studyCardsFromJson(v: unknown): StudyCard[] | null {
  if (!Array.isArray(v)) {
    return null;
  }

  const cards = v.map(cardFromJson);

  return cards.every((c) => c !== null) ? cards : null;
}
