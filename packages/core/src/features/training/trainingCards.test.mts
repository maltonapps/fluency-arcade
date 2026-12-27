/**
 * Unit tests for a set's card on the training start screen (#1436).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { askableWords, loadPack } from "../../packs/index.ts";
import type { TrainingSet } from "./training.ts";
import { rightAtLastWords, trainingCard } from "./trainingCards.ts";

const pack = await loadPack("es-en");
const words = askableWords(pack).slice(0, 5);

const set: TrainingSet = {
  reason: { kind: "due" },
  game: "multiple-choice",
  direction: null,
  itemIds: words.map((w) => w.id),
  ms: 1,
  right: null,
};

describe("trainingCard", () => {
  it("names the first three words in the target language, then how many more", () => {
    const { words: shown, more } = trainingCard(pack, set);

    assert.deepEqual(
      shown.map((w) => [w.text, w.lang]),
      words.slice(0, 3).map((w) => [w.target, "es"]),
    );
    assert.equal(more, 2);
  });

  it("names them as they are asked: by meaning into the target language", () => {
    const { words: shown } = trainingCard(pack, {
      ...set,
      game: "word-strike",
      direction: "toTarget",
      itemIds: [words[0].id],
    });

    assert.deepEqual(
      shown.map((w) => [w.text, w.lang]),
      [[words[0].base[0], "en"]],
    );
  });

  it("has none more when it names them all, and skips one the pack no longer has", () => {
    const { words: shown, more } = trainingCard(pack, {
      ...set,
      itemIds: ["gone", words[1].id],
    });

    assert.equal(shown.length, 1);
    assert.equal(more, 0);
  });
});

describe("rightAtLastWords", () => {
  it("names the first trouble words right, and how many more", () => {
    const ids = words.map((w) => w.id);
    const { words: shown, more } = rightAtLastWords(pack, [
      { ...set, reason: { kind: "due" }, right: ids },
      {
        ...set,
        reason: { kind: "trouble" },
        itemIds: ids,
        right: ids.slice(1),
      },
    ]);

    assert.deepEqual(
      shown.map((w) => w.text),
      words.slice(1, 4).map((w) => w.target),
    );
    assert.equal(more, 1);
  });
});
