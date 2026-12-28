/**
 * Unit tests for the gallery's topics worked out from the app's Wordbook
 * (#1455), as its route sends it.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type {
  GroupedEntry,
  WordbookGroups,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import { offeredTopics } from "@fluency-arcade/core/game/minigames/shared/topicWords";
import { loadPack } from "@fluency-arcade/core/packs/index";

import { bookTopics } from "./bookTopics.ts";

const pack = await loadPack("es-en");
const topicsOf = (id: string) => pack.words.find((w) => w.id === id)?.topics;
/** A word in one topic only, the `n`th of it. */
const only = (topic: string, n: number) =>
  pack.words.filter(
    (w) => !w.retired && w.topics?.length === 1 && w.topics[0] === topic,
  )[n].id;
/** A word in food and another topic too. */
const shared = pack.words.find(
  (w) => !w.retired && w.topics?.includes("food") && w.topics.length === 2,
);

type Labels = Record<keyof WordbookGroups["groups"], string[]>;

const bookOf = (ids: Labels): WordbookGroups["groups"] => {
  const group = (label: keyof Labels) =>
    ids[label].map(
      (itemId) => ({ itemId, label: { label } }) as unknown as GroupedEntry,
    );

  return {
    due: group("due"),
    learning: group("learning"),
    new: group("new"),
    solid: group("solid"),
  };
};
const at = (ids: Labels, topic: string) =>
  bookTopics(pack, bookOf(ids)).find((t) => t.topic === topic);

describe("bookTopics", () => {
  it("counts every group's words as met and only SOLID ones as painted", () => {
    const food = at(
      {
        due: [only("food", 0)],
        learning: [only("food", 1)],
        new: [only("food", 2)],
        solid: [only("food", 3), only("food", 4)],
      },
      "food",
    );

    assert.equal(food?.met, 5);
    assert.equal(food.painted, 2);
    assert.ok(food.words >= 20);
  });

  it("counts a word of two topics in both", () => {
    assert.ok(shared);
    const ids = { due: [], learning: [], new: [], solid: [shared.id] };

    for (const topic of topicsOf(shared.id) ?? []) {
      assert.equal(at(ids, topic)?.painted, 1, topic);
    }
  });

  it("has every offered topic, in order, for an empty Wordbook, phrases left out", () => {
    const topics = bookTopics(
      pack,
      bookOf({ due: [], learning: ["phrase.hello"], new: [], solid: [] }),
    );

    assert.deepEqual(
      topics.map((t) => t.topic),
      offeredTopics(pack, "words"),
    );
    assert.ok(topics.every((t) => t.met === 0 && t.painted === 0));
  });
});
