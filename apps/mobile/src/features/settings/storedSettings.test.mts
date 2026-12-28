/**
 * Unit tests for reading the settings the device remembers: the chosen
 * language pack, the difficulty (shared and each arcade game's own), Word
 * Strike's direction, the
 * sound button, story mode's difficulty, the word level (#1247) and the word
 * lessons done (#1342).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { anyLessonDone } from "@fluency-arcade/core/features/lessons/lessonsDone";

import {
  difficultyOf,
  parseSettings,
  withLevelResult,
} from "./storedSettings.ts";

/** Nothing stored: a first launch. */
const NONE = {
  packId: null,
  difficulty: null,
  direction: null,
  studyDirection: null,
  sound: null,
  storyDifficulty: null,
  levelCheck: null,
  levelNudges: null,
  ownDifficulty: {
    wordbies: null,
    "typing-race": null,
    listening: null,
    numbers: null,
    "red-pen": null,
    "road-signs": null,
  },
  wordLevel: null,
  studyTopic: {},
  lessonsDone: {},
  studyType: null,
  studyBoth: null,
  reminder: null,
  offlinePlay: null,
};

describe("parseSettings", () => {
  it("has no language, Normal, base to target on a first launch", () => {
    assert.deepEqual(parseSettings(NONE), {
      packId: null,
      difficulty: "normal",
      direction: "toTarget",
      studyDirection: "toBase",
      sound: "on",
      storyDifficulty: "easy",
      levelCheck: null,
      levelNudges: 0,
      ownDifficulty: {},
      wordLevel: 1,
      studyTopic: {},
      lessonsDone: {},
      studyType: "flashcards",
      studyBoth: "one",
      reminder: "off",
      offlinePlay: [],
    });
  });

  it("keeps every remembered setting", () => {
    const stored = {
      levelCheck: "done",
      packId: "es-en",
      difficulty: "hard",
      direction: "toBase",
      studyDirection: "toTarget",
      sound: "off",
      storyDifficulty: "hard",
      ownDifficulty: { wordbies: "easy", "typing-race": "hard" },
      studyTopic: { "es-en": "food", "ko-en": "home" },
      studyType: "gap-guard",
      studyBoth: "both",
      reminder: "on",
      offlinePlay: ["a1", "a2"],
    };

    assert.deepEqual(
      parseSettings({
        ...stored,
        levelNudges: "3",
        offlinePlay: "a1,a2",
        wordLevel: "2",
        ownDifficulty: {
          ...stored.ownDifficulty,
          listening: null,
          numbers: null,
          "red-pen": null,
          "road-signs": null,
        },
        lessonsDone: { "ko-en": '{"food":[1,3],"home":[2]}' },
      }),
      {
        ...stored,
        levelNudges: 3,
        wordLevel: 2,
        lessonsDone: { "ko-en": { food: [1, 3], home: [2] } },
      },
    );
  });

  it("falls back to base to target for values it doesn't know", () => {
    const { direction, studyDirection } = parseSettings({
      ...NONE,
      direction: "sideways",
      studyDirection: "up",
    });

    assert.equal(direction, "toTarget");
    assert.equal(studyDirection, "toBase");
  });

  it("has OFFLINE PLAY on for no account until one turns it on", () => {
    assert.deepEqual(
      parseSettings({ ...NONE, offlinePlay: "" }).offlinePlay,
      [],
    );
    assert.deepEqual(
      parseSettings({ ...NONE, offlinePlay: "a1" }).offlinePlay,
      ["a1"],
    );
  });

  it("keeps the daily reminder off unless it was turned on", () => {
    assert.equal(parseSettings({ ...NONE, reminder: "yes" }).reminder, "off");
  });

  it("asks for the language again when the remembered one is unknown", () => {
    assert.equal(parseSettings({ ...NONE, packId: "xx-en" }).packId, null);
  });

  it("keeps a remembered course for any player language", () => {
    assert.equal(parseSettings({ ...NONE, packId: "en-ko" }).packId, "en-ko");
  });

  it("falls back to Normal for a difficulty it doesn't know", () => {
    assert.equal(
      parseSettings({ ...NONE, difficulty: "brutal" }).difficulty,
      "normal",
    );
  });

  it("falls back to Easy for a story difficulty it doesn't know", () => {
    assert.equal(
      parseSettings({ ...NONE, storyDifficulty: "normal" }).storyDifficulty,
      "easy",
    );
  });

  it("keeps sound on for a value it doesn't know", () => {
    assert.equal(parseSettings({ ...NONE, sound: "loud" }).sound, "on");
  });

  it("hasn't had the level check for a value it doesn't know", () => {
    for (const levelCheck of ["yes", "played", "played:"]) {
      assert.equal(parseSettings({ ...NONE, levelCheck }).levelCheck, null);
    }
  });

  it("keeps the account that has played", () => {
    assert.equal(
      parseSettings({ ...NONE, levelCheck: "played:ana" }).levelCheck,
      "played:ana",
    );
  });

  it("has no game over nudges left for a count it doesn't know", () => {
    for (const levelNudges of ["6", "-1", "2.5", "two", ""]) {
      assert.equal(parseSettings({ ...NONE, levelNudges }).levelNudges, 0);
    }

    assert.equal(parseSettings({ ...NONE, levelNudges: "5" }).levelNudges, 5);
  });

  it("leaves out a game's own difficulty it doesn't know, so the game plays the shared one", () => {
    assert.deepEqual(
      parseSettings({
        ...NONE,
        ownDifficulty: { ...NONE.ownDifficulty, listening: "brutal" },
      }).ownDifficulty,
      {},
    );
  });

  it("starts new words at word level 1 for a level it doesn't know", () => {
    for (const wordLevel of ["0", "4", "1.5", "two"]) {
      assert.equal(parseSettings({ ...NONE, wordLevel }).wordLevel, 1);
    }

    assert.equal(parseSettings({ ...NONE, wordLevel: "3" }).wordLevel, 3);
  });

  it("studies ALL in a pack with no study TOPIC, or one it doesn't know", () => {
    assert.deepEqual(
      parseSettings({
        ...NONE,
        studyTopic: { "es-en": "all", "fr-en": "dragons", "ko-en": null },
      }).studyTopic,
      {},
    );
  });

  it("has no lessons done in a pack with none stored, or a value it can't read", () => {
    const { lessonsDone } = parseSettings({
      ...NONE,
      lessonsDone: { "es-en": null, "fr-en": "{oops", "ko-en": '{"food":[2]}' },
    });

    assert.deepEqual(lessonsDone["ko-en"], { food: [2] });
    assert.equal(anyLessonDone(lessonsDone["es-en"] ?? {}), false);
    assert.equal(anyLessonDone(lessonsDone["fr-en"] ?? {}), false);
  });

  it("studies Flashcards on one direction for a TYPE or BOTH it doesn't know", () => {
    const { studyType, studyBoth } = parseSettings({
      ...NONE,
      studyType: "juggling",
      studyBoth: "yes",
    });

    assert.equal(studyType, "flashcards");
    assert.equal(studyBoth, "one");
  });
});

describe("difficultyOf", () => {
  const settings = {
    ...parseSettings(NONE),
    difficulty: "hard" as const,
    ownDifficulty: { wordbies: "easy" as const },
  };

  it("is a game's own difficulty once the player has set it there", () => {
    assert.equal(difficultyOf(settings, "wordbies"), "easy");
  });

  it("is the shared difficulty until then", () => {
    assert.equal(difficultyOf(settings, "listening"), "hard");
  });
});

describe("withLevelResult", () => {
  const before = parseSettings(NONE);

  it("starts a game whose difficulty was never changed on the level's", () => {
    const after = withLevelResult(before, 0);

    assert.equal(after.difficulty, "easy");
    assert.equal(difficultyOf(after, "listening"), "easy");
    // Nothing is kept for the game: it follows the shared difficulty.
    assert.deepEqual(after.ownDifficulty, {});
  });

  it("leaves a game the player set on its own difficulty", () => {
    const after = withLevelResult(
      { ...before, ownDifficulty: { wordbies: "hard" } },
      0,
    );

    assert.equal(difficultyOf(after, "wordbies"), "hard");
    assert.equal(difficultyOf(after, "listening"), "easy");
  });

  it("sets the word level and the game over nudges with it", () => {
    const after = withLevelResult(before, 2);

    assert.equal(after.difficulty, "hard");
    assert.equal(after.wordLevel, 3);
    assert.equal(after.levelNudges, 5);
  });
});
