/**
 * Unit tests for study exercises (#786): a study deck dealt into a drill's
 * practice duel, and Flashcards when a drill has too few words; Gap Guard
 * and Sentence building (#882) dealt from the deck's words with a sentence.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { LanguagePack } from "../../packs/types.ts";
import {
  drillPractice,
  exerciseDeal,
  exerciseFirst,
  exerciseWords,
  playedExercise,
  sentenceCounts,
  shownExercises,
  STUDY_EXERCISES,
  studyDeckOf,
  type StudyExercise,
} from "./studyExercises.ts";
import { sessionSize } from "./studyOptions.ts";

const word = (id: string, retired = false) => ({
  id,
  target: `t-${id}`,
  base: [`b-${id}`],
  tier: 1,
  ...(retired ? { retired } : {}),
});
const pack = {
  meta: { id: "xx", target: { code: "xx" }, base: { code: "en" } },
  matching: {},
  words: ["a", "b", "c", "d", "e", "f"]
    .map((id) => word(id))
    .concat(word("r", true)),
  gaps: [{ id: "g1", tests: "a", tier: 1 }],
  grammar: [],
  phrases: [],
} as unknown as LanguagePack;

/** A gap sentence of `words` words testing `tests`. */
const gap = (tests: string, words = 4) => ({
  id: `g-${tests}`,
  tests,
  tier: 1,
  sentence: `${Array.from({ length: words - 1 }, () => "w").join(" ")} ___`,
  answer: `t-${tests}`,
  translation: "t",
  options: [`t-${tests}`],
});
/**
 * Words a to e have a gap sentence Sentence building can build; f's is too
 * long to build, so only Gap Guard asks it; g and h have none.
 */
const sentencePack = {
  ...pack,
  words: ["a", "b", "c", "d", "e", "f", "g", "h"].map((id) => word(id)),
  gaps: [gap("a"), gap("b"), gap("c"), gap("d"), gap("e"), gap("f", 12)],
  grammar: [],
  phrases: [],
} as unknown as LanguagePack;

/** The drills that ask a word itself. */
const WORD_DRILLS = [
  "word-strike",
  "multiple-choice",
  "matching-pairs",
] as const satisfies readonly StudyExercise[];
/** The pack with phrases p1 to p6, which no word drill can ask. */
const phrasePack = {
  ...sentencePack,
  phrases: ["p1", "p2", "p3", "p4", "p5", "p6"].map((id) => word(id)),
} as unknown as LanguagePack;

describe("drillPractice", () => {
  it("hands Word Strike the dealt words, asked in the study direction", () => {
    assert.deepEqual(
      drillPractice("word-strike", pack, ["e", "a", "c", "b", "d"], "toBase"),
      { kind: "toBase", itemIds: ["e", "a", "c", "b", "d"] },
    );
  });

  it("falls back to Flashcards under 5 words it can ask", () => {
    // A retired word and a gap sentence can't be asked by a word drill.
    assert.equal(
      drillPractice(
        "matching-pairs",
        pack,
        ["a", "b", "c", "r", "g1"],
        "toBase",
      ),
      null,
    );
  });

  it("plays Multiple choice and Matching pairs as their own practice duels, with no direction", () => {
    const dealt = ["a", "b", "c", "d", "e", "r"];

    assert.deepEqual(drillPractice("multiple-choice", pack, dealt, "toBase"), {
      kind: "multiple-choice",
      itemIds: ["a", "b", "c", "d", "e"],
    });
    assert.equal(
      drillPractice("matching-pairs", pack, dealt, "toTarget")?.kind,
      "matching-pairs",
    );
  });

  it("is null for Flashcards, study mode's own session", () => {
    assert.equal(
      drillPractice("flashcards", pack, ["a", "b", "c", "d", "e"], "toBase"),
      null,
    );
  });
});

const deck = (words: number, gaps?: number, sentences?: number) => ({
  words,
  wordDrills: { words },
  sentences: {
    ...(gaps !== undefined && { "gap-guard": gaps }),
    ...(sentences !== undefined && { "sentence-building": sentences }),
  },
});

describe("drillPractice for the sentence drills", () => {
  it("hands Gap Guard the dealt words it has a gap sentence for", () => {
    assert.deepEqual(
      drillPractice(
        "gap-guard",
        sentencePack,
        ["g", "a", "b", "c", "d", "f"],
        "toBase",
      ),
      { kind: "gap-guard", itemIds: ["a", "b", "c", "d", "f"] },
    );
  });

  it("falls back to Flashcards under 5 sentences Sentence building can build", () => {
    assert.equal(
      drillPractice(
        "sentence-building",
        sentencePack,
        ["a", "b", "c", "d", "f"],
        "toTarget",
      ),
      null,
    );
  });
});

describe("exerciseDeal", () => {
  it("keeps a sentence drill's words before cutting to the session's size", () => {
    assert.deepEqual(
      exerciseDeal("gap-guard", sentencePack, ["g", "a", "h", "b", "c"], 2),
      ["a", "b"],
    );
  });

  it("leaves out a sentence Sentence building can't build", () => {
    assert.deepEqual(
      exerciseDeal("sentence-building", sentencePack, ["f", "a", "g"]),
      ["a"],
    );
  });

  it("deals Flashcards words and phrases as dealt", () => {
    assert.deepEqual(
      exerciseDeal("flashcards", phrasePack, ["p1", "a", "h"], 2),
      ["p1", "a"],
    );
  });

  it("keeps a word drill's words, in their order, before cutting to the session's size", () => {
    for (const drill of WORD_DRILLS) {
      assert.deepEqual(
        exerciseDeal(drill, phrasePack, ["p1", "g", "p2", "a", "h"], 2),
        ["g", "a"],
      );
    }
  });
});

describe("sentenceCounts", () => {
  it("counts the words each sentence drill can ask", () => {
    assert.deepEqual(sentenceCounts(sentencePack, ["a", "f", "g"]), {
      "gap-guard": 2,
      "sentence-building": 1,
    });
  });

  it("leaves out a drill the pack has nothing for", () => {
    assert.deepEqual(
      sentenceCounts({ ...sentencePack, gaps: [] }, ["a", "f"]),
      {},
    );
  });
});

describe("studyDeckOf", () => {
  it("counts the deck as each exercise and keeps the first card each deals", () => {
    assert.deepEqual(studyDeckOf(sentencePack, ["g", "f", "a"]), {
      words: 3,
      wordDrills: { words: 3, first: "g" },
      sentences: { "gap-guard": 2, "sentence-building": 1 },
      first: { words: "g", "gap-guard": "f", "sentence-building": "a" },
      topics: {},
    });
  });

  it("counts each topic the pack offers, as the deck's words in it", () => {
    // 20 food words (the least a topic is offered at), f0 to f19, f0 and
    // f1 with a gap sentence; one travel word, too few to be offered.
    const food = Array.from({ length: 20 }, (_, i) => ({
      ...word(`f${String(i)}`),
      topics: ["food"],
    }));
    const topicPack = {
      ...sentencePack,
      words: [...food, { ...word("bus"), topics: ["travel"] }, word("big")],
      gaps: [gap("f0"), gap("f1", 12)],
    } as unknown as LanguagePack;

    assert.deepEqual(
      studyDeckOf(topicPack, ["big", "f1", "bus", "f0", "f2"]).topics,
      {
        food: {
          words: 3,
          wordDrills: { words: 3, first: "f1" },
          sentences: { "gap-guard": 2, "sentence-building": 1 },
          first: { words: "f1", "gap-guard": "f1", "sentence-building": "f0" },
        },
      },
    );
  });

  it("has no first card for an empty deck", () => {
    const empty = studyDeckOf(sentencePack, []);

    assert.deepEqual(empty.first, {});
    assert.deepEqual(empty.wordDrills, { words: 0 });
  });
});

describe("exerciseFirst", () => {
  const studied = studyDeckOf(sentencePack, ["g", "f", "a"]);

  it("is the deck's first word for Flashcards and the word drills", () => {
    assert.equal(exerciseFirst("flashcards", studied), "g");
    assert.equal(exerciseFirst("matching-pairs", studied), "g");
  });

  it("is the first word, past a phrase, for a word drill", () => {
    const mixed = studyDeckOf(phrasePack, ["p1", "g", "a"]);

    assert.equal(exerciseFirst("flashcards", mixed), "p1");

    for (const drill of WORD_DRILLS) {
      assert.equal(exerciseFirst(drill, mixed), "g");
    }
  });

  it("is the first word a sentence drill can ask", () => {
    assert.equal(exerciseFirst("gap-guard", studied), "f");
    assert.equal(exerciseFirst("sentence-building", studied), "a");
  });
});

describe("a word drill's SIZE, count and deal agree", () => {
  const words = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const phrases = ["p1", "p2", "p3", "p4", "p5", "p6"];

  for (const [name, ids, asked] of [
    [
      "words and phrases mixed",
      ["p1", "a", "b", "p2", "c", "d", "e", "p3", "f"],
      6,
    ],
    ["words only", words, 8],
    ["mostly phrases", [...phrases, "a", "b", "c", "d"], 4],
    ["phrases only", phrases, 0],
  ] as const) {
    it(`on a deck of ${name}`, () => {
      const studied = studyDeckOf(phrasePack, ids);

      assert.equal(exerciseWords("flashcards", studied), ids.length);

      for (const drill of WORD_DRILLS) {
        const open = asked >= 5;

        assert.equal(exerciseWords(drill, studied), asked);
        assert.equal(
          playedExercise(drill, studied),
          open ? drill : "flashcards",
        );

        for (let chosen = 1; chosen <= ids.length; chosen++) {
          const size = sessionSize(chosen, asked, false, drill);
          const dealt = exerciseDeal(drill, phrasePack, ids, size);

          assert.equal(new Set(dealt).size, size);
          assert.deepEqual(
            drillPractice(drill, phrasePack, dealt, "toBase")?.itemIds,
            open ? dealt : undefined,
          );
        }
      }
    });
  }
});

describe("shownExercises", () => {
  it("lists every exercise while the deck isn't known", () => {
    assert.deepEqual(shownExercises(null), STUDY_EXERCISES);
  });

  it("leaves out a sentence drill the pack has nothing for", () => {
    assert.deepEqual(shownExercises(deck(9, 3)), [
      "flashcards",
      "word-strike",
      "multiple-choice",
      "matching-pairs",
      "gap-guard",
    ]);
  });
});

describe("playedExercise", () => {
  it("is the deck's chosen drill when it deals 5 words or more", () => {
    assert.equal(playedExercise("word-strike", deck(5)), "word-strike");
  });

  it("is Flashcards while the deck deals fewer than 5", () => {
    assert.equal(playedExercise("matching-pairs", deck(4)), "flashcards");
  });

  it("keeps the chosen drill while the deck's size isn't known", () => {
    assert.equal(playedExercise("multiple-choice", null), "multiple-choice");
  });

  it("goes by a sentence drill's own count, not the deck's", () => {
    assert.equal(playedExercise("gap-guard", deck(20, 4, 9)), "flashcards");
    assert.equal(
      playedExercise("sentence-building", deck(3, 4, 5)),
      "sentence-building",
    );
  });

  it("is Flashcards for a sentence drill the pack has nothing for", () => {
    assert.equal(playedExercise("gap-guard", deck(20)), "flashcards");
  });
});
