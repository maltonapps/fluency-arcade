/**
 * Unit tests for WEAK SPOTS' RIGHT BUT SLOW (#1212, rules from #591): the
 * words the player knows but answers slowly, over the last 30 days.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FLASHCARDS_ID, STUDY } from "../../config/game.ts";
import type { PromptKind, Reason } from "../../game/types.ts";
import type { LanguagePack } from "../../packs/types.ts";
import { type SlowRow, slowWordIds, slowWords } from "./slowWords.ts";

const NOW = new Date("2026-12-23T12:00:00Z");
const DAY = 86_400_000;

const item = (id: string, more: { retired?: boolean } = {}) => ({
  id,
  target: id,
  base: [id],
  tier: 1,
  ...more,
});

const PACK = {
  words: [
    item("a"),
    item("b"),
    item("c"),
    item("d"),
    item("old", { retired: true }),
  ].map((w) => ({ ...w, kind: "word" })),
  gaps: [],
  grammar: [{ id: "g", kind: "grammar", target: "을", base: "object" }],
  phrases: [{ ...item("hi"), kind: "phrase" }],
} as unknown as LanguagePack;

const answer = (
  itemId: string,
  answerMs: number | null,
  outcome: Reason = "correct",
  more: Partial<SlowRow> = {},
): SlowRow => ({
  itemId,
  promptKind: "toBase" satisfies PromptKind,
  outcome,
  answerMs,
  at: new Date(NOW.getTime() - DAY),
  minigameId: "word-strike",
  ...more,
});

/** Right answers to `itemId` taking these times. */
const rights = (itemId: string, times: number[], more: Partial<SlowRow> = {}) =>
  times.map((ms) => answer(itemId, ms, "correct", more));

describe("slowWords", () => {
  it("keeps a word with 3 timed right answers whose typical time is over 3 seconds", () => {
    const rows = [
      ...rights("a", [3_100, 3_200, 9_000]),
      ...rights("b", [3_000, 3_000, 9_000]),
      ...rights("c", [5_000, 5_000]),
    ];

    assert.deepEqual(slowWords(PACK, rows, NOW), [
      { itemId: "a", typicalMs: 3_200 },
    ]);
  });

  it("takes the median of an even count", () => {
    const rows = rights("a", [3_000, 3_200, 3_400, 9_000]);

    assert.deepEqual(slowWords(PACK, rows, NOW), [
      { itemId: "a", typicalMs: 3_300 },
    ]);
  });

  it("needs 3 timed right answers: untimed ones don't count", () => {
    const rows = [...rights("a", [4_000, 4_000]), answer("a", null)];

    assert.deepEqual(slowWords(PACK, rows, NOW), []);
  });

  it("needs 80% of its answers right, timeouts counting as misses", () => {
    const four = rights("a", [4_000, 4_000, 4_000, 4_000]);

    assert.deepEqual(
      slowWords(PACK, [...four, answer("a", 4_000, "wrong")], NOW).length,
      1,
    );
    assert.deepEqual(
      slowWords(
        PACK,
        [...four, answer("a", null, "wrong"), answer("a", null, "timeout")],
        NOW,
      ),
      [],
    );
  });

  it("puts the slowest first, then item id", () => {
    const rows = [
      ...rights("c", [4_000, 4_000, 4_000]),
      ...rights("b", [5_000, 5_000, 5_000]),
      ...rights("a", [4_000, 4_000, 4_000]),
    ];

    assert.deepEqual(
      slowWords(PACK, rows, NOW).map((s) => s.itemId),
      ["b", "a", "c"],
    );
  });

  it("never counts a phrase, a retired word, a grammar point, a gap, Typing race or flashcards", () => {
    const slow = [4_000, 4_000, 4_000];
    const rows = [
      ...rights("hi", slow),
      ...rights("old", slow),
      ...rights("g", slow),
      ...rights("a", slow, { promptKind: "gap" }),
      ...rights("b", slow, { promptKind: "typing" }),
      ...rights("c", slow, { minigameId: FLASHCARDS_ID }),
    ];

    assert.deepEqual(slowWords(PACK, rows, NOW), []);
  });

  it("counts Matching pairs' answers", () => {
    const rows = rights("a", [4_000, 4_000, 4_000], {
      promptKind: "matchToTarget",
    });

    assert.equal(slowWords(PACK, rows, NOW).length, 1);
  });

  it("reads only the last 30 days", () => {
    const old = { at: new Date(NOW.getTime() - 31 * DAY) };
    const rows = [
      ...rights("a", [4_000, 4_000]),
      ...rights("a", [4_000], old),
      // A month-old miss doesn't cut its share right either.
      ...rights("b", [4_000, 4_000, 4_000, 4_000]),
      answer("b", null, "wrong", old),
    ];

    assert.deepEqual(
      slowWords(PACK, rows, NOW).map((s) => s.itemId),
      ["b"],
    );
  });
});

describe("slowWordIds", () => {
  it("lists the slow words, slowest first, at most a linked deck's", () => {
    const words = Array.from({ length: 120 }, (_, i) => ({
      ...item(`w${String(i).padStart(3, "0")}`),
      kind: "word",
    }));
    const pack = { ...PACK, words } as unknown as LanguagePack;
    const rows = words.flatMap((w, i) =>
      rights(w.id, [4_000 + i, 4_000 + i, 4_000 + i]),
    );
    const ids = slowWordIds(pack, rows, NOW);

    assert.equal(ids.length, STUDY.missedMax);
    assert.equal(ids.at(0), "w119");
  });
});
