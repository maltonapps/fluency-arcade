/**
 * The study screen's options board as both apps show it (#1090, #1094):
 * the deck each row's choices deal, what every row can take now, and the
 * value one ◂ ▸ step picks. The apps keep the choices (remembered or not)
 * and draw the rows.
 */
import { DIFFICULTIES, SETTING_KEYS, STUDY } from "../../config/game.ts";
import type { Difficulty, Direction } from "../../game/types.ts";
import type { Topic } from "../../packs/topics.ts";
import {
  type DeckCounts,
  exerciseOpen,
  exerciseWords,
  playedExercise,
  STUDY_EXERCISES,
  type StudyDeck,
  type StudyExercise,
} from "./studyExercises.ts";
import {
  directionOpen,
  openingWay,
  sessionSize,
  sizeMax,
  sizeMin,
  stepValue,
  STUDY_DIRECTIONS,
  type StudyDirection,
} from "./studyOptions.ts";
import { SHELF_SETS, type StudySet } from "./studySets.ts";
import type { StudyShelf } from "./studyShelf.ts";

/** The options board's rows, top to bottom (round 72 option A). */
export const BOARD_ROWS = [
  "deck",
  "topic",
  "level",
  "direction",
  "size",
  "type",
] as const;
export type BoardRow = (typeof BOARD_ROWS)[number];

/** The deck a link opened the screen on: a story mode scene's, a game over's missed words (LAST GAME's, over the shelf's), or WEAK SPOTS' mixed-up or slow words (#1212). */
type BoardLink = {
  set: "scene" | "missed" | "mixed" | "slow";
  deck: StudyDeck;
};

/** What START plays: the deck, the topic it is narrowed to (none: ALL), its direction, the exercise and how many cards. */
export type StudyChoice = {
  set: StudySet;
  topic?: Topic;
  direction: StudyDirection;
  type: StudyExercise;
  size: number;
};

/** DECK's values, in order: a story mode scene's, MIXED UP's or RIGHT BUT SLOW's when the screen was opened from one, then LAST GAME and the shelf's own. */
export const boardSets = (link: StudySet | null): StudySet[] => [
  ...(link === "scene" || link === "mixed" || link === "slow" ? [link] : []),
  "missed",
  ...SHELF_SETS,
];

/** Where a pack's study TOPIC is remembered (#1245), on the web and the device alike. */
export const studyTopicKey = (packId: string): string =>
  `${SETTING_KEYS.studyTopic}:${packId}`;

/** The topic a remembered TOPIC plays: it where the pack offers it; undefined (ALL) for ALL or any other. */
export const boardTopic = (
  topics: readonly Topic[],
  stored: string,
): Topic | undefined => topics.find((t) => t === stored);

/**
 * The topic a visit holds on its own, apart from the remembered TOPIC: ALL
 * when a link opened the board on a deck (STUDY MISSED, a scene's STUDY,
 * the Wordbook's PRACTISE on DUE), so a topic picked another day doesn't cut those words, and the
 * remembered one is left as it is; null to follow the remembered TOPIC,
 * as with no such link or a link that names its own topic (saved).
 */
export const linkTopic = (
  asksForDeck: boolean,
  asked: Topic | null,
): "all" | null => (asksForDeck && !asked ? "all" : null);

/**
 * The deck a due link (`?deck=due`, the Wordbook's PRACTISE, #1414) asks
 * for: DUE when anything is due in any topic, as the count beside PRACTISE
 * says, or when the shelf couldn't be read; null when nothing is, or for
 * any other link (`due` false), so the board picks its own.
 */
export const dueOpening = (
  due: boolean,
  shelf: StudyShelf | null,
): "due" | null =>
  due && (!shelf || shelf.dueDecks.both.words > 0) ? "due" : null;

/** A deck narrowed to a topic's words (#1245); the deck itself under ALL (no topic). */
function topicDeck(deck: StudyDeck, topic: Topic | undefined): DeckCounts {
  return topic ? (deck.topics[topic] ?? NO_WORDS) : deck;
}

/**
 * The deck DECK opens on: the one a link asks for, else DUE when anything
 * is due either way, else NEW WORDS. With a topic (#1245), counted in it,
 * and when that deck has none of its words, the first shelf deck that has
 * some (NEW WORDS at the board's difficulty), so a topic never opens on an
 * empty deck while another has its words; under ALL, as before.
 */
export function openingSet(
  asked: StudySet | null,
  shelf: StudyShelf | null,
  inTopic?: { topic: Topic; difficulty: Difficulty },
): StudySet {
  if (asked) {
    return asked;
  }

  const topic = inTopic?.topic;
  const picked =
    shelf && topicDeck(shelf.dueDecks.both, topic).words === 0 ? "new" : "due";

  if (!shelf || !inTopic) {
    return picked;
  }

  const has = (set: StudySet) => {
    const deck = boardDeck(set, shelf, null, "both", inTopic.difficulty);

    return deck === null || hasWords(topicDeck(deck, topic));
  };

  return has(picked) ? picked : (SHELF_SETS.find(has) ?? picked);
}

/** A deck with nothing to deal. */
const NO_WORDS: DeckCounts = {
  words: 0,
  wordDrills: { words: 0 },
  sentences: {},
  first: {},
};

/** LAST GAME before the account's first game: nothing to deal. */
const NO_GAME: StudyDeck = { ...NO_WORDS, topics: {} };

/**
 * A deck as the board deals it: DUE in the direction (BOTH's own), NEW
 * WORDS at the difficulty, LAST GAME a game over's link's (which wins) or
 * the shelf's, and a scene's, MIXED UP's and RIGHT BUT SLOW's from their link. Null when the shelf didn't
 * load (counts unknown: START still deals).
 */
function boardDeck(
  set: StudySet,
  shelf: StudyShelf | null,
  link: BoardLink | null,
  direction: StudyDirection,
  difficulty: Difficulty,
): StudyDeck | null {
  if (link?.set === set) {
    return link.deck;
  }

  if (!shelf) {
    return null;
  }

  switch (set) {
    case "due":
      return shelf.dueDecks[direction];
    case "new":
      return shelf.newDecks[difficulty];
    case "missed":
      return shelf.lastGame ?? NO_GAME;
    case "scene":
    case "mixed":
    case "slow":
      return null;
    default:
      return shelf[set];
  }
}

/**
 * The deck DECK opens on for a link that asks for a TYPE (TRIPS YOU UP's
 * gap sentences, #592): the opening deck when it can be played as that
 * type, else the first in DECK's order that can, else the opening deck
 * (TYPE then falls back as for any deck too small). A deck isn't known
 * while the shelf didn't load, and START then deals, so it counts as one
 * that can.
 */
export function typeOpeningSet(
  opened: StudySet,
  type: StudyExercise,
  s: {
    shelf: StudyShelf | null;
    link: BoardLink | null;
    direction: StudyDirection;
    difficulty: Difficulty;
    topic?: Topic;
  },
): StudySet {
  const playable = (set: StudySet) => {
    const deck = boardDeck(set, s.shelf, s.link, s.direction, s.difficulty);

    return (
      deck === null ||
      exerciseOpen(type, exerciseWords(type, topicDeck(deck, s.topic)))
    );
  };

  return playable(opened)
    ? opened
    : (boardSets(s.link?.set ?? null).find(playable) ?? opened);
}

/** Whether a deck has words to deal, or isn't known (the shelf didn't load), so START still deals. */
export const hasWords = (deck: DeckCounts | null): boolean =>
  deck === null || deck.words > 0;

/** The board's choices as the app keeps them. */
export type BoardState = {
  shelf: StudyShelf | null;
  link: BoardLink | null;
  /** DECK's value now, and the one it opened on (`openingSet`). */
  set: StudySet;
  openedOn: StudySet;
  /** Whether DIRECTION was stepped since the screen opened. */
  wayPicked: boolean;
  /** The remembered single direction, and whether BOTH is remembered on. */
  remembered: Direction;
  both: boolean;
  /** The remembered TYPE. */
  storedType: StudyExercise;
  /** SIZE as moved; null until it is. */
  chosenSize: number | null;
  difficulty: Difficulty;
  /** The topics the pack offers (`offeredTopics` with WORDS; none: no TOPIC row), and the remembered TOPIC: a topic id, or `all`. */
  topics: readonly Topic[];
  storedTopic: string;
  /** The remembered TOPIC as the screen opened, which a DUE opening's way is decided by, once. */
  openedTopic: string;
};

/**
 * The board as shown: DIRECTION's single way (a DUE opening takes the way
 * with cards (in the topic it opened on) due when the remembered one has none, until DIRECTION is
 * stepped), BOTH only under Flashcards, TYPE back to Flashcards for a deck
 * too small for the drill, SIZE at `STUDY.size` (all of a game over's
 * missed words) held to the deck; TOPIC (#1245) narrowing every deck to
 * its words, ALL for a topic the pack doesn't offer; and which values each
 * row can take: an empty deck, a type the deck has too few words for and
 * BOTH under a drill are skipped, LEVEL is greyed off NEW WORDS, and a
 * pack with no topics has no TOPIC row.
 */
export function studyBoard(s: BoardState) {
  const { shelf, link, set, difficulty } = s;
  const topic = boardTopic(s.topics, s.storedTopic);
  const openedTopic = boardTopic(s.topics, s.openedTopic);
  const single =
    s.wayPicked || s.openedOn !== "due" || shelf === null
      ? s.remembered
      : openingWay(s.remembered, {
          toTarget: topicDeck(shelf.dueDecks.toTarget, openedTopic).words,
          toBase: topicDeck(shelf.dueDecks.toBase, openedTopic).words,
        });
  const direction: StudyDirection =
    s.both && s.storedType === "flashcards" ? "both" : single;
  const deckOf = (d: StudySet) => {
    const whole = boardDeck(d, shelf, link, direction, difficulty);

    return whole && topicDeck(whole, topic);
  };
  const deck = deckOf(set);
  const type = playedExercise(s.storedType, deck);
  const count = exerciseWords(type, deck);
  const size =
    count === null
      ? STUDY.size
      : sessionSize(
          s.chosenSize,
          count,
          link?.set === "missed" && set === "missed",
          type,
        );
  const choice: StudyChoice = {
    set,
    ...(topic && { topic }),
    direction,
    type,
    size,
  };

  return {
    choice,
    single,
    deck,
    count,
    sets: boardSets(link?.set ?? null),
    topic: topic ?? ("all" as const),
    topicValues: ["all", ...s.topics] as const,
    difficulty,
    open: {
      deck: (d: StudySet) => hasWords(deckOf(d)),
      type: (e: StudyExercise) =>
        deck === null || exerciseOpen(e, exerciseWords(e, deck)),
      direction: (d: StudyDirection) => directionOpen(d, type),
      row: (r: BoardRow) =>
        r === "topic" ? s.topics.length > 0 : r !== "level" || set === "new",
    },
  };
}

export type StudyBoard = ReturnType<typeof studyBoard>;

/** What one ◂ ▸ step on a row picks. */
export type BoardStep =
  | { row: "deck"; set: StudySet }
  | { row: "topic"; topic: Topic | "all" }
  | { row: "level"; difficulty: Difficulty }
  | { row: "direction"; direction: StudyDirection }
  | { row: "size"; size: number }
  | { row: "type"; type: StudyExercise };

/**
 * The value `delta` steps a row to, past the ones it can't take now;
 * SIZE moves by one within its least and greatest. Null for SIZE while
 * the deck is unknown.
 */
export function stepBoard(
  board: StudyBoard,
  row: BoardRow,
  delta: 1 | -1,
): BoardStep | null {
  const { choice, open, count } = board;

  switch (row) {
    case "deck":
      return {
        row,
        set: stepValue(board.sets, choice.set, delta, open.deck),
      };
    case "topic":
      return {
        row,
        topic: stepValue(board.topicValues, board.topic, delta, () => true),
      };
    case "level":
      return {
        row,
        difficulty: stepValue(
          DIFFICULTIES,
          board.difficulty,
          delta,
          () => true,
        ),
      };
    case "direction":
      return {
        row,
        direction: stepValue(
          STUDY_DIRECTIONS,
          choice.direction,
          delta,
          open.direction,
        ),
      };
    case "size":
      return count === null
        ? null
        : {
            row,
            size: Math.max(
              sizeMin(choice.type, count),
              Math.min(choice.size + delta, sizeMax(count)),
            ),
          };
    case "type":
      return {
        row,
        type: stepValue(STUDY_EXERCISES, choice.type, delta, open.type),
      };
  }
}
