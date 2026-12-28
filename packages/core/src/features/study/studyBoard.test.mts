/**
 * Unit tests for the study screen's options board as both apps show it
 * (#1090, #1094): which deck it opens on, and each row's choices with the
 * ones it can't take now greyed (#1415).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  type BoardState,
  dueOpening,
  linkTopic,
  openingSet,
  studyBoard,
  typeOpeningSet,
} from "./studyBoard.ts";
import type { StudyDeck } from "./studyExercises.ts";
import type { StudyShelf } from "./studyShelf.ts";

const counts = (words: number, gaps = words) => ({
  words,
  wordDrills: { words },
  sentences: { "gap-guard": gaps },
  first: {},
});

/** A deck of `words` words, `gaps` with a gap sentence, and `food` of them in FOOD AND DRINK (HOME offered, with none). */
const deck = (words: number, gaps = words, food = 0): StudyDeck => ({
  ...counts(words, gaps),
  topics: { food: counts(food), home: counts(0) },
});

/** A shelf with `due` cards due each way, 30 new words and a last game that missed 6. */
function shelfOf(due: { toTarget: number; toBase: number }): StudyShelf {
  const none = deck(0);
  const both = due.toTarget + due.toBase;

  return {
    due: {
      toTarget: { due: [], tomorrow: 0, cards: 0 },
      toBase: { due: [], tomorrow: 0, cards: 0 },
    },
    items: 0,
    dueSentences: { toTarget: {}, toBase: {} },
    answerMs: 3000,
    newWords: { easy: 30, normal: 30, hard: 30 },
    newSentences: { easy: {}, normal: {}, hard: {} },
    trouble: none,
    learning: none,
    justMet: none,
    solid: none,
    dueDecks: {
      toTarget: deck(due.toTarget),
      toBase: deck(due.toBase),
      both: deck(both),
    },
    newDecks: { easy: deck(30), normal: deck(30), hard: deck(30, 2) },
    lastGame: deck(6),
  };
}

const state = (over: Partial<BoardState>): BoardState => ({
  shelf: shelfOf({ toTarget: 0, toBase: 12 }),
  link: null,
  set: "due",
  openedOn: "due",
  wayPicked: false,
  remembered: "toBase",
  both: false,
  storedType: "flashcards",
  chosenSize: null,
  difficulty: "normal",
  topics: ["food", "home"],
  storedTopic: "all",
  openedTopic: "all",
  ...over,
});

/** A row's choices that can't be picked now, in the list's order. */
const greyed = <T,>(choices: readonly { value: T; open: boolean }[]) =>
  choices.filter((c) => !c.open).map((c) => c.value);
const values = <T,>(choices: readonly { value: T }[]) =>
  choices.map((c) => c.value);

describe("studyBoard", () => {
  it("deals DUE in the direction, ten cards to start", () => {
    const board = studyBoard(state({}));

    assert.deepEqual(board.choice, {
      set: "due",
      direction: "toBase",
      type: "flashcards",
      size: 10,
    });
    assert.equal(board.count, 12);
  });

  it("opens DIRECTION on the way with cards due until it is stepped", () => {
    const shelf = shelfOf({ toTarget: 4, toBase: 0 });

    assert.equal(studyBoard(state({ shelf })).choice.direction, "toTarget");
    assert.equal(
      studyBoard(state({ shelf, wayPicked: true })).choice.direction,
      "toBase",
    );
  });

  it("keeps BOTH for Flashcards, and greys it under a drill", () => {
    const flashcards = studyBoard(state({ both: true }));
    const drill = studyBoard(state({ both: true, storedType: "gap-guard" }));

    assert.equal(flashcards.choice.direction, "both");
    assert.equal(drill.choice.direction, "toBase");
    assert.deepEqual(greyed(flashcards.choices.direction), []);
    assert.deepEqual(values(drill.choices.direction), [
      "toBase",
      "toTarget",
      "both",
    ]);
    assert.deepEqual(greyed(drill.choices.direction), ["both"]);
  });

  it("puts a drill back on the last single way picked, not the first one", () => {
    const board = studyBoard(
      state({
        shelf: shelfOf({ toTarget: 5, toBase: 12 }),
        both: true,
        storedType: "word-strike",
        remembered: "toTarget",
        wayPicked: true,
      }),
    );

    assert.equal(board.choice.direction, "toTarget");
    assert.deepEqual(greyed(board.choices.direction), ["both"]);
  });

  it("plays Flashcards when the deck has too few words for the drill", () => {
    const board = studyBoard(
      state({ set: "new", difficulty: "hard", storedType: "gap-guard" }),
    );

    assert.equal(board.choice.type, "flashcards");
    assert.deepEqual(greyed(board.choices.type), [
      "gap-guard",
      "sentence-building",
    ]);
  });

  it("counts only words for a word drill, and greys it under 5 of them", () => {
    const mixed = { ...deck(14), wordDrills: { words: 12 } };
    const missed = (link: StudyDeck, storedType: BoardState["storedType"]) =>
      studyBoard(
        state({
          set: "missed",
          link: { set: "missed", deck: link },
          storedType,
        }),
      );
    const drill = missed(mixed, "word-strike");

    assert.equal(drill.count, 12);
    assert.equal(drill.choice.size, 12);
    assert.equal(missed(mixed, "flashcards").count, 14);

    const phrases = missed(
      { ...deck(14), wordDrills: { words: 4 } },
      "word-strike",
    );

    assert.equal(phrases.choice.type, "flashcards");

    assert.deepEqual(greyed(phrases.choices.type).slice(0, 3), [
      "word-strike",
      "multiple-choice",
      "matching-pairs",
    ]);
  });

  it("opens a game over's LAST GAME at all its words, over the shelf's", () => {
    const board = studyBoard(
      state({ set: "missed", link: { set: "missed", deck: deck(14) } }),
    );

    assert.equal(board.count, 14);
    assert.equal(board.choice.size, 14);
    assert.equal(studyBoard(state({ set: "missed" })).choice.size, 6);
  });

  it("puts a scene's deck first, and greys the empty decks", () => {
    const board = studyBoard(
      state({ link: { set: "scene", deck: deck(8) }, set: "scene" }),
    );

    assert.deepEqual(values(board.choices.deck), [
      "scene",
      "missed",
      "due",
      "new",
      "trouble",
      "learning",
      "justMet",
      "solid",
    ]);
    assert.deepEqual(greyed(board.choices.deck), [
      "trouble",
      "learning",
      "justMet",
      "solid",
    ]);
  });

  it("puts MIXED UP's or RIGHT BUT SLOW's linked deck first, ten cards to start", () => {
    for (const set of ["mixed", "slow"] as const) {
      const board = studyBoard(state({ link: { set, deck: deck(14) }, set }));

      assert.deepEqual(values(board.choices.deck).slice(0, 2), [set, "missed"]);
      assert.equal(board.count, 14);
      assert.equal(board.choice.size, 10);
    }

    assert.equal(
      values(studyBoard(state({})).choices.deck).includes("mixed"),
      false,
    );
  });

  it("greys no deck and no type while the shelf is unknown", () => {
    const { choices } = studyBoard(state({ shelf: null }));

    assert.deepEqual(greyed(choices.deck), []);
    assert.deepEqual(greyed(choices.type), []);
  });

  it("has LEVEL's choices for NEW WORDS only", () => {
    assert.deepEqual(values(studyBoard(state({ set: "new" })).choices.level), [
      "easy",
      "normal",
      "hard",
    ]);

    for (const set of ["due", "missed", "trouble"] as const) {
      assert.deepEqual(studyBoard(state({ set })).choices.level, []);
    }
  });
});

describe("studyBoard with a topic", () => {
  const shelf = {
    ...shelfOf({ toTarget: 0, toBase: 12 }),
    dueDecks: {
      toTarget: deck(0),
      toBase: deck(12, 12, 7),
      both: deck(12, 12, 7),
    },
  };

  it("narrows the deck to the topic's words, and deals it", () => {
    const board = studyBoard(state({ shelf, storedTopic: "food" }));

    assert.equal(board.topic, "food");
    assert.equal(board.count, 7);
    assert.deepEqual(board.choice, {
      set: "due",
      direction: "toBase",
      type: "flashcards",
      size: 7,
      topic: "food",
    });
  });

  it("opens DIRECTION on the way with the topic's cards due", () => {
    // 12 due target → base, none of them food; 3 base → target, all food.
    const board = studyBoard(
      state({
        shelf: {
          ...shelf,
          dueDecks: {
            toTarget: deck(3, 3, 3),
            toBase: deck(12),
            both: deck(15, 15, 3),
          },
        },
        openedTopic: "food",
        storedTopic: "food",
      }),
    );

    assert.equal(board.choice.direction, "toTarget");
    assert.equal(board.count, 3);
  });

  it("keeps the opening way when TOPIC changes, as it is decided once", () => {
    const board = studyBoard(
      state({
        shelf: {
          ...shelf,
          dueDecks: {
            toTarget: deck(3, 3, 3),
            toBase: deck(12),
            both: deck(15, 15, 3),
          },
        },
        openedTopic: "all",
        storedTopic: "food",
      }),
    );

    assert.equal(board.choice.direction, "toBase");
  });

  it("plays ALL for a topic the pack doesn't offer", () => {
    const board = studyBoard(state({ shelf, storedTopic: "travel" }));

    assert.equal(board.topic, "all");
    assert.equal(board.count, 12);
    assert.equal(board.choice.topic, undefined);
  });

  it("greys the decks with none of the topic's words, and the drills it has too few for", () => {
    const board = studyBoard(
      state({ shelf, storedTopic: "home", storedType: "gap-guard" }),
    );

    assert.deepEqual(greyed(board.choices.deck), values(board.choices.deck));
    assert.equal(greyed(board.choices.type).includes("gap-guard"), true);
    assert.equal(board.choice.type, "flashcards");
  });

  it("lists ALL then the pack's topics for TOPIC, and nothing in a pack with none", () => {
    assert.deepEqual(values(studyBoard(state({})).choices.topic), [
      "all",
      "food",
      "home",
    ]);

    const none = studyBoard(state({ topics: [], storedTopic: "food" }));

    assert.deepEqual(none.choices.topic, []);
    assert.equal(none.topic, "all");
  });
});

describe("linkTopic", () => {
  it("opens a link's own deck (STUDY MISSED, a scene) on ALL for the visit", () => {
    assert.equal(linkTopic(true, null), "all");
  });

  it("follows the remembered topic without a linked deck, or when the link names a topic", () => {
    assert.equal(linkTopic(false, null), null);
    assert.equal(linkTopic(true, "food"), null);
  });
});

describe("dueOpening", () => {
  it("asks for DUE when a due link finds anything due, whatever topic is remembered", () => {
    // Three words due, none of them FOOD AND DRINK, the remembered topic.
    const shelf = shelfOf({ toTarget: 3, toBase: 0 });

    assert.equal(dueOpening(true, shelf), "due");
    // The visit holds TOPIC on ALL, so all three are dealt.
    assert.equal(linkTopic(dueOpening(true, shelf) !== null, null), "all");
  });

  it("asks for no deck when nothing is due, or without a due link", () => {
    assert.equal(dueOpening(true, shelfOf({ toTarget: 0, toBase: 0 })), null);
    assert.equal(dueOpening(false, shelfOf({ toTarget: 3, toBase: 0 })), null);
  });

  it("asks for DUE when the shelf couldn't be read, as the board does", () => {
    assert.equal(dueOpening(true, null), "due");
  });
});

describe("openingSet", () => {
  it("opens on the linked deck, else DUE with cards due, else NEW WORDS", () => {
    const none = shelfOf({ toTarget: 0, toBase: 0 });

    assert.equal(openingSet("missed", none), "missed");
    assert.equal(openingSet(null, shelfOf({ toTarget: 1, toBase: 0 })), "due");
    assert.equal(openingSet(null, none), "new");
    assert.equal(openingSet(null, null), "due");
  });

  const food = { topic: "food", difficulty: "normal" } as const;

  it("opens on NEW WORDS when nothing in the topic is due", () => {
    const due = shelfOf({ toTarget: 3, toBase: 0 });
    const shelf = {
      ...due,
      newDecks: { easy: deck(30), normal: deck(30, 30, 4), hard: deck(30) },
    };

    assert.equal(openingSet(null, shelf, food), "new");
    assert.equal(
      openingSet(
        null,
        { ...shelf, dueDecks: { ...due.dueDecks, both: deck(3, 3, 1) } },
        food,
      ),
      "due",
    );
  });

  it("opens on the first shelf deck with the topic's words when DUE and NEW WORDS have none", () => {
    // Nothing due or new in FOOD at NORMAL; LAST GAME and LEARNING hold some.
    const shelf = {
      ...shelfOf({ toTarget: 0, toBase: 0 }),
      lastGame: deck(6, 6, 2),
      learning: deck(5, 5, 3),
      justMet: deck(4, 4, 2),
    };

    assert.equal(openingSet(null, shelf, food), "learning");
    assert.equal(
      openingSet(null, shelf, { topic: "food", difficulty: "hard" }),
      "learning",
    );
    // Nothing in the topic anywhere on the shelf: NEW WORDS, as before.
    assert.equal(
      openingSet(null, { ...shelf, learning: deck(5), justMet: deck(4) }, food),
      "new",
    );
  });

  it("leaves ALL's opening as it was, even on an empty NEW WORDS", () => {
    const shelf = {
      ...shelfOf({ toTarget: 0, toBase: 0 }),
      newDecks: { easy: deck(0), normal: deck(0), hard: deck(0) },
      learning: deck(5),
    };

    assert.equal(openingSet(null, shelf), "new");
  });
});

describe("typeOpeningSet", () => {
  const opening = (
    shelf: StudyShelf | null,
    opened: "due" | "new" = "due",
    over: Partial<Parameters<typeof typeOpeningSet>[2]> = {},
  ) =>
    typeOpeningSet(opened, "gap-guard", {
      shelf,
      link: null,
      direction: "toTarget",
      difficulty: "normal",
      ...over,
    });

  it("keeps the opening deck when it can be played as the asked type", () => {
    assert.equal(opening(shelfOf({ toTarget: 8, toBase: 0 })), "due");
  });

  it("moves to the first deck in DECK's order that can, when it can't", () => {
    // 3 due, under the drill's 5: LAST GAME's 6 are next in DECK's order.
    assert.equal(opening(shelfOf({ toTarget: 3, toBase: 0 })), "missed");
    assert.equal(
      opening({ ...shelfOf({ toTarget: 3, toBase: 0 }), lastGame: null }),
      "new",
    );
    // HARD's new words have 2 gap sentences: the next deck with 5 is taken.
    assert.equal(
      opening(
        {
          ...shelfOf({ toTarget: 0, toBase: 0 }),
          lastGame: null,
          trouble: deck(7),
        },
        "new",
        { difficulty: "hard" },
      ),
      "trouble",
    );
  });

  it("counts only the topic's words", () => {
    // 8 due, none of them food; LAST GAME's 6 neither; NEW WORDS' 30 hold 5.
    const shelf = {
      ...shelfOf({ toTarget: 8, toBase: 0 }),
      newDecks: { easy: deck(30), normal: deck(30, 30, 5), hard: deck(30) },
    };

    assert.equal(opening(shelf, "due", { topic: "food" }), "new");
  });

  it("keeps the opening deck when no deck can, or the shelf isn't known", () => {
    const none = { ...shelfOf({ toTarget: 0, toBase: 0 }), lastGame: null };
    const empty = {
      ...none,
      newDecks: { easy: deck(30, 0), normal: deck(30, 0), hard: deck(30, 0) },
    };

    assert.equal(opening(empty, "new"), "new");
    assert.equal(opening(null), "due");
  });
});
