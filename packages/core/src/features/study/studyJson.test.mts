/**
 * Unit tests for reading the study routes' JSON (#780): the shelf and a
 * session's dealt cards, as the mobile app gets them.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  focusDeckFromJson,
  studyCardsFromJson,
  studyShelfFromJson,
} from "./studyJson.ts";

const SHELF = {
  due: {
    toTarget: { due: ["gato.cat"], tomorrow: 1, cards: 3 },
    toBase: { due: [], tomorrow: 0, cards: 0 },
  },
  items: 4,
  dueSentences: {
    toTarget: { "gap-guard": 1, "sentence-building": 0 },
    toBase: {},
  },
  answerMs: 4000,
  newWords: { easy: 10, normal: 20, hard: 30 },
  newSentences: {
    easy: { "gap-guard": 4 },
    normal: { "gap-guard": 8 },
    hard: { "gap-guard": 12 },
  },
  trouble: {
    words: 6,
    wordDrills: { words: 6, first: "gato.cat" },
    sentences: { "gap-guard": 2 },
    first: { words: "gato.cat", "gap-guard": "perro.dog" },
    topics: {
      food: {
        words: 2,
        wordDrills: { words: 2 },
        sentences: { "gap-guard": 1 },
        first: {},
      },
    },
  },
  learning: {
    words: 0,
    wordDrills: { words: 0 },
    sentences: {},
    first: {},
    topics: {},
  },
  justMet: {
    words: 3,
    wordDrills: { words: 3, first: "gato.cat" },
    sentences: { "sentence-building": 1 },
    first: { words: "gato.cat", "sentence-building": "gato.cat" },
    topics: {},
  },
  solid: {
    words: 0,
    wordDrills: { words: 0 },
    sentences: {},
    first: {},
    topics: {},
  },
  dueDecks: {
    toTarget: {
      words: 1,
      wordDrills: { words: 1, first: "gato.cat" },
      sentences: {},
      first: { words: "gato.cat" },
      topics: {},
    },
    toBase: {
      words: 0,
      wordDrills: { words: 0 },
      sentences: {},
      first: {},
      topics: {},
    },
    both: {
      words: 1,
      wordDrills: { words: 1, first: "gato.cat" },
      sentences: {},
      first: { words: "gato.cat" },
      topics: {},
    },
  },
  newDecks: {
    easy: {
      words: 10,
      wordDrills: { words: 10, first: "perro.dog" },
      sentences: {},
      first: { words: "perro.dog" },
      topics: {},
    },
    normal: {
      words: 20,
      wordDrills: { words: 20, first: "perro.dog" },
      sentences: {},
      first: { words: "perro.dog" },
      topics: {},
    },
    hard: {
      words: 30,
      wordDrills: { words: 30, first: "perro.dog" },
      sentences: {},
      first: { words: "perro.dog" },
      topics: {},
    },
  },
  lastGame: {
    words: 1,
    wordDrills: { words: 1, first: "gato.cat" },
    sentences: {},
    first: { words: "gato.cat" },
    topics: {},
  },
};

describe("studyShelfFromJson", () => {
  it("reads a shelf as the route sends it", () => {
    assert.deepEqual(
      studyShelfFromJson(JSON.parse(JSON.stringify(SHELF))),
      SHELF,
    );
  });

  it("reads an account with no game yet: no LAST GAME", () => {
    const shelf = { ...SHELF, lastGame: null };

    assert.deepEqual(studyShelfFromJson(shelf), shelf);
  });

  it("reads a deck from before TOPIC (#1245) as one with no topics", () => {
    const trouble = {
      words: SHELF.trouble.words,
      wordDrills: SHELF.trouble.wordDrills,
      sentences: SHELF.trouble.sentences,
      first: SHELF.trouble.first,
    };

    assert.deepEqual(studyShelfFromJson({ ...SHELF, trouble })?.trouble, {
      ...trouble,
      topics: {},
    });
  });

  it("reads a deck from before the word drills' own count (#1394) as dealing them every item", () => {
    const { wordDrills, ...solid } = {
      ...SHELF.solid,
      words: 7,
      first: { words: "gato.cat" },
      wordDrills: { words: 7, first: "gato.cat" },
    };

    assert.deepEqual(studyShelfFromJson({ ...SHELF, solid })?.solid, {
      ...solid,
      wordDrills,
    });
  });

  it("leaves out a topic it doesn't know", () => {
    const trouble = {
      ...SHELF.trouble,
      topics: { ...SHELF.trouble.topics, space: SHELF.trouble.topics.food },
    };

    assert.deepEqual(
      studyShelfFromJson({ ...SHELF, trouble })?.trouble,
      SHELF.trouble,
    );
  });

  for (const [name, bad] of [
    ["nothing", null],
    ["a list", []],
    [
      "a missing direction",
      { ...SHELF, due: { toTarget: SHELF.due.toTarget } },
    ],
    [
      "a due list that isn't ids",
      {
        ...SHELF,
        due: { ...SHELF.due, toBase: { due: [1], tomorrow: 0, cards: 0 } },
      },
    ],
    ["no answer time", { ...SHELF, answerMs: "4s" }],
    ["no Wordbook item count", { ...SHELF, items: undefined }],
    ["a missing difficulty", { ...SHELF, newWords: { easy: 1, normal: 2 } }],
    [
      "a sentence count for a drill it doesn't know",
      {
        ...SHELF,
        newSentences: { ...SHELF.newSentences, easy: { "word-strike": 3 } },
      },
    ],
    ["no due sentence counts", { ...SHELF, dueSentences: undefined }],
    ["no TROUBLE WORDS deck", { ...SHELF, trouble: undefined }],
    [
      "a LEARNING deck with no word count",
      { ...SHELF, learning: { sentences: {} } },
    ],
    [
      "word drills with no count",
      { ...SHELF, solid: { ...SHELF.solid, wordDrills: { first: "a" } } },
    ],
    [
      "a word drills' first card that isn't an id",
      {
        ...SHELF,
        solid: { ...SHELF.solid, wordDrills: { words: 1, first: 1 } },
      },
    ],
    ["no JUST MET deck", { ...SHELF, justMet: undefined }],
    ["a SOLID deck with no sentence counts", { ...SHELF, solid: { words: 2 } }],
    [
      "a first card for an exercise it doesn't know",
      {
        ...SHELF,
        solid: { words: 2, sentences: {}, first: { matching: "a" } },
      },
    ],
    [
      "no BOTH DUE deck",
      { ...SHELF, dueDecks: { ...SHELF.dueDecks, both: undefined } },
    ],
    ["no NEW WORDS decks", { ...SHELF, newDecks: undefined }],
    [
      "a topic's deck with no word count",
      {
        ...SHELF,
        trouble: { ...SHELF.trouble, topics: { food: { sentences: {} } } },
      },
    ],
    [
      "a LAST GAME with no count",
      { ...SHELF, lastGame: { ...SHELF.lastGame, words: "1" } },
    ],
  ] as const) {
    it(`is null for ${name}`, () => {
      assert.equal(studyShelfFromJson(bad), null);
    });
  }
});

describe("focusDeckFromJson", () => {
  const deck = {
    words: 2,
    wordDrills: { words: 1, first: "gato.cat" },
    sentences: { "gap-guard": 1 },
    first: { words: "gato.cat" },
    topics: {},
  };

  it("reads the deck the route adds for ?deck=mixed or ?deck=slow (#1213)", () => {
    assert.deepEqual(
      focusDeckFromJson(
        JSON.parse(JSON.stringify({ ...SHELF, focusDeck: deck })),
      ),
      deck,
    );
  });

  it("reads none from a server from before it, or a deck it can't read", () => {
    assert.equal(focusDeckFromJson(SHELF), null);
    assert.equal(focusDeckFromJson({ ...SHELF, focusDeck: null }), null);
    assert.equal(
      focusDeckFromJson({ ...SHELF, focusDeck: { words: -1 } }),
      null,
    );
    assert.equal(focusDeckFromJson(null), null);
  });
});

describe("studyCardsFromJson", () => {
  it("reads dealt cards, their answers' times as dates", () => {
    assert.deepEqual(
      studyCardsFromJson([
        {
          itemId: "gato.cat",
          answers: [
            { at: "2026-12-01T10:00:00.000Z", right: true, rating: "good" },
            { at: "2026-12-02T10:00:00.000Z", right: false, rating: null },
            { at: "2026-12-03T10:00:00.000Z", right: true },
          ],
          note: "A pet.",
          direction: "toTarget",
        },
        { itemId: "perro.dog", direction: "toBase", answers: [], note: null },
      ]),
      [
        {
          itemId: "gato.cat",
          answers: [
            {
              at: new Date("2026-12-01T10:00:00.000Z"),
              right: true,
              rating: "good",
            },
            {
              at: new Date("2026-12-02T10:00:00.000Z"),
              right: false,
              rating: null,
            },
            {
              at: new Date("2026-12-03T10:00:00.000Z"),
              right: true,
              rating: null,
            },
          ],
          note: "A pet.",
          direction: "toTarget",
        },
        { itemId: "perro.dog", direction: "toBase", answers: [], note: null },
      ],
    );
  });

  for (const [name, bad] of [
    ["nothing", null],
    ["an object", {}],
    ["a card without an id", [{ answers: [], note: null }]],
    [
      "a time that isn't one",
      [{ itemId: "a", answers: [{ at: "soon", right: true }], note: null }],
    ],
    [
      "a rating that isn't one",
      [
        {
          itemId: "a",
          answers: [
            { at: "2026-12-01T10:00:00.000Z", right: true, rating: "meh" },
          ],
          note: null,
        },
      ],
    ],
    [
      "a note that isn't text",
      [{ itemId: "a", direction: "toBase", answers: [], note: 3 }],
    ],
    ["a card with no direction", [{ itemId: "a", answers: [], note: null }]],
  ] as const) {
    it(`is null for ${name}`, () => {
      assert.equal(studyCardsFromJson(bad), null);
    });
  }
});
