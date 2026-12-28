/**
 * Unit tests for the server's check that a round names a real prompt of the pack.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FLASHCARDS_ID } from "@fluency-arcade/core/config/game";
import {
  startSession,
  studyRecordOf,
  studyReducer,
} from "@fluency-arcade/core/features/study/flashcards";
import { listPacks, loadPack } from "@fluency-arcade/core/packs/index";

import {
  kindAsks,
  namesPrompt,
  packPrompts,
  phraseOptions,
} from "./roundPrompt.ts";

const prompts = packPrompts({
  words: [{ id: "w1" }, { id: "w2" }],
  phrases: [{ id: "p1" }],
  gaps: [{ id: "g1", tests: "w2" }],
});
const round = (promptKind: string, promptId: string, itemId: string) =>
  ({ promptKind, promptId, itemId }) as Parameters<typeof namesPrompt>[1];

describe("a round's prompt", () => {
  it("is a word asked as itself in the translate and match kinds", () => {
    assert.ok(namesPrompt(prompts, round("toTarget", "w1", "w1")));
    assert.ok(namesPrompt(prompts, round("matchToTarget", "w1", "w1")));
    assert.ok(!namesPrompt(prompts, round("toBase", "w1", "w2")));
    assert.ok(!namesPrompt(prompts, round("toBase", "w9", "w9")));
  });

  it("is a phrase asked as itself to base, only in a daily run", () => {
    const daily = { daily: true };

    assert.ok(namesPrompt(prompts, round("toBase", "p1", "p1"), daily));
    assert.ok(!namesPrompt(prompts, round("toBase", "p1", "w1"), daily));
    assert.ok(!namesPrompt(prompts, round("gap", "p1", "p1"), daily));
    assert.ok(!namesPrompt(prompts, round("toTarget", "p1", "p1"), daily));
    assert.ok(!namesPrompt(prompts, round("typing", "p1", "p1"), daily));
    assert.ok(!namesPrompt(prompts, round("toBase", "p1", "p1")));
    assert.ok(
      !namesPrompt(prompts, round("toBase", "p1", "p1"), { daily: false }),
    );
  });

  it("is a phrase asked as itself either way in a flashcard session", () => {
    const flashcards = { flashcards: true };

    assert.ok(namesPrompt(prompts, round("toBase", "p1", "p1"), flashcards));
    assert.ok(namesPrompt(prompts, round("toTarget", "p1", "p1"), flashcards));
    assert.ok(!namesPrompt(prompts, round("toBase", "p1", "w1"), flashcards));
    assert.ok(!namesPrompt(prompts, round("toTarget", "p9", "p9"), flashcards));
    assert.ok(!namesPrompt(prompts, round("gap", "p1", "p1"), flashcards));
    assert.ok(!namesPrompt(prompts, round("typing", "p1", "p1"), flashcards));
    assert.ok(!namesPrompt(prompts, round("toTarget", "p1", "p1")));
  });

  it("is every round of a flashcard session with a pack's phrase, as an app sends it", async () => {
    const packs = await Promise.all(listPacks().map((m) => loadPack(m.id)));
    const pack = packs.find((p) => p.phrases.length > 0);

    assert.ok(pack);
    const phrase = pack.phrases[0].id;
    const word = pack.words[0].id;
    const at = 1_000;
    let s = startSession([phrase, word], at);

    for (const rating of ["good", "again", "good", "easy"] as const) {
      s = studyReducer(s, { type: "flip", at });
      s = studyReducer(s, { type: "rate", rating, at });
    }

    const record = studyRecordOf(
      "d1",
      {
        packId: pack.meta.id,
        direction: null,
        directions: new Map([
          [phrase, "toTarget"],
          [word, "toBase"],
        ]),
      },
      s,
      at,
    );

    assert.ok(record.rounds.some((r) => r.itemId === phrase));
    assert.ok(
      record.rounds.every((r) =>
        namesPrompt(packPrompts(pack), r, { flashcards: true }),
      ),
    );
  });

  it("is a gap sentence under the item it tests", () => {
    assert.ok(namesPrompt(prompts, round("gap", "g1", "w2")));
    assert.ok(!namesPrompt(prompts, round("gap", "g1", "w1")));
  });

  it("is a typed word or a typed gap sentence in Typing race", () => {
    assert.ok(namesPrompt(prompts, round("typing", "w1", "w1")));
    assert.ok(namesPrompt(prompts, round("typing", "g1", "w2")));
    assert.ok(!namesPrompt(prompts, round("typing", "g1", "w1")));
    assert.ok(!namesPrompt(prompts, round("typing", "w1", "w2")));
  });
});

describe("the phrases a duel may ask", () => {
  const phrase = round("toTarget", "p1", "p1");
  const toBase = round("toBase", "p1", "p1");

  it("is either way for a flashcard session", () => {
    const options = phraseOptions({ minigameId: FLASHCARDS_ID, daily: null });

    assert.ok(namesPrompt(prompts, phrase, options));
    assert.ok(namesPrompt(prompts, toBase, options));
  });

  it("is to base only for a daily run, and none for any other game", () => {
    const daily = phraseOptions({
      minigameId: "word-strike",
      daily: { day: "2026-12-21" },
    });
    const game = phraseOptions({ minigameId: "word-strike" });

    assert.ok(namesPrompt(prompts, toBase, daily));
    assert.ok(!namesPrompt(prompts, phrase, daily));
    assert.ok(!namesPrompt(prompts, toBase, game));
    assert.ok(!namesPrompt(prompts, phrase, game));
  });
});

describe("which items a prompt kind asks", () => {
  it("is words for translate and match, gap-tested items for gap, both for typing", () => {
    assert.deepEqual(
      (
        [
          "toTarget",
          "toBase",
          "matchToTarget",
          "matchToBase",
          "gap",
          "typing",
        ] as const
      ).map(kindAsks),
      ["word", "word", "word", "word", "gap", "both"],
    );
  });
});
