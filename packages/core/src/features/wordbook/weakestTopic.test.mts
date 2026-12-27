/**
 * Unit tests for WEAK SPOTS' weakest topic (#1033): the played offered
 * topic with the lowest SOLID share, once the answered words are not all one
 * topic's (#1339).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { AnswerRow } from "../../game/fsrs/dueCards.ts";
import type { PromptKind, Reason } from "../../game/types.ts";
import { listPacks, loadPack } from "../../packs/index.ts";
import type { LanguagePack } from "../../packs/types.ts";
import { breakdownTopics } from "../progress-page/breakdown.ts";
import type { Label } from "./itemLabel.ts";
import { weakestTopic } from "./weakestTopic.ts";

const AT = new Date("2026-12-19T12:00:00Z");

const word = (id: string, topics?: string[]) => ({
  id,
  target: id,
  base: [id],
  tier: 1,
  ...(topics ? { topics } : {}),
});

/** `n` words tagged with `topic`, ids `<topic>0`, `<topic>1`, … */
const many = (topic: string, n = 20) =>
  Array.from({ length: n }, (_, i) => word(`${topic}${String(i)}`, [topic]));

const packOf = (words: ReturnType<typeof word>[]) =>
  ({ words, gaps: [], grammar: [], phrases: [] }) as unknown as LanguagePack;

/** Food, home and travel offered, 20 words each. */
const PACK = packOf([...many("travel"), ...many("food"), ...many("home")]);

const row = (
  itemId: string,
  outcome: Reason = "correct",
  promptKind: PromptKind = "toBase",
): AnswerRow => ({
  itemId,
  promptKind,
  outcome,
  at: AT,
  answerBy: null,
});

/** Items with labels: the first `n` of a topic's words, each `label`. */
const labelled = (topic: string, n: number, label: Label = "solid") =>
  Array.from({ length: n }, (_, i) => ({
    itemId: `${topic}${String(i)}`,
    label: { label } as never,
  }));

/** One answer for each of a topic's first `n` words, `right` of them right. */
const answered = (topic: string, n: number, right = n) =>
  Array.from({ length: n }, (_, i) =>
    row(`${topic}${String(i)}`, i < right ? "correct" : "wrong"),
  );

describe("weakestTopic", () => {
  it("is the played topic with the lowest SOLID share, out of its words", () => {
    const rows = [...answered("food", 10), ...answered("travel", 10)];
    const items = [...labelled("food", 8), ...labelled("travel", 3)];

    assert.deepEqual(weakestTopic(PACK, rows, items), {
      topic: "travel",
      solid: 3,
      total: 20,
    });
  });

  it("breaks a tie by the lower right share", () => {
    const rows = [...answered("food", 10, 9), ...answered("travel", 10, 4)];
    const items = [...labelled("food", 5), ...labelled("travel", 5)];

    assert.equal(weakestTopic(PACK, rows, items)?.topic, "travel");
  });

  it("breaks a tie in both by the topics' order", () => {
    const rows = [...answered("travel", 4, 2), ...answered("food", 4, 2)];

    assert.equal(weakestTopic(PACK, rows, [])?.topic, "food");
  });

  it("never picks a topic none of whose words were answered", () => {
    const rows = [...answered("food", 20), ...answered("travel", 20)];
    const items = [...labelled("food", 19), ...labelled("travel", 19)];

    assert.equal(weakestTopic(PACK, rows, items)?.topic, "food");
  });

  it("is none while only one topic has a word answered (#1339)", () => {
    assert.equal(
      weakestTopic(PACK, answered("food", 10), labelled("food", 3)),
      null,
    );
    assert.equal(weakestTopic(PACK, answered("food", 10, 0), []), null);
  });

  it("is none while one topic holds every answered word, though one of them is also in a second topic (#1339)", () => {
    // `shared` is a food word and a home word, as 병원 is BODY and TOWN.
    const pack = packOf([
      ...many("food"),
      ...many("home"),
      word("shared", ["food", "home"]),
    ]);
    const run = [...answered("food", 9), row("shared")];

    assert.equal(weakestTopic(pack, run, []), null);
    assert.equal(weakestTopic(pack, [row("shared", "wrong")], []), null);
    // A word only home has: no one topic holds them all.
    assert.deepEqual(weakestTopic(pack, [...run, row("home0", "wrong")], []), {
      topic: "home",
      solid: 0,
      total: 21,
    });
  });

  it("counts an all-SOLID topic as one of the two played", () => {
    const rows = [...answered("food", 20), ...answered("home", 1)];

    assert.deepEqual(weakestTopic(PACK, rows, labelled("food", 20)), {
      topic: "home",
      solid: 0,
      total: 20,
    });
  });

  it("never picks a topic whose words are all SOLID", () => {
    const rows = [...answered("food", 20), ...answered("home", 5)];
    const items = [...labelled("food", 20), ...labelled("home", 1)];

    assert.equal(weakestTopic(PACK, rows, items)?.topic, "home");
    assert.equal(weakestTopic(PACK, answered("food", 20), items), null);
  });

  it("leaves Typing race's rounds out", () => {
    const rows = [row("food0", "wrong", "typing")];

    assert.equal(weakestTopic(PACK, rows, []), null);
  });

  it("is none with nothing played or in a pack with no offered topics", () => {
    assert.equal(weakestTopic(PACK, [], []), null);
    assert.equal(
      weakestTopic(packOf(many("food", 19)), answered("food", 5), []),
      null,
    );
  });
});

describe("weakestTopic over the real packs", () => {
  for (const { id } of listPacks()) {
    it(`${id}: all of one topic's words answered names no weakest topic, for every topic`, async () => {
      const pack = await loadPack(id);
      const topics = [...breakdownTopics(pack)];

      assert.ok(topics.length > 0);

      for (const [topic, words] of topics) {
        const rows = [...words].map((itemId) => row(itemId, "wrong"));

        assert.equal(weakestTopic(pack, rows, []), null, topic);
      }
    });
  }
});
