/**
 * Unit tests for WEAK SPOTS' MIXED UP (#1212, rules from #591): the pairs
 * of words the player answers with each other, over the last 30 days.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FLASHCARDS_ID, STUDY } from "../../config/game.ts";
import type { PromptKind, Reason } from "../../game/types.ts";
import { loadPack } from "../../packs/index.ts";
import type { LanguagePack } from "../../packs/types.ts";
import { mixedUpIds, mixedUpPairs, type MixRow } from "./mixedUp.ts";

const NOW = new Date("2026-12-23T12:00:00Z");
const DAY = 86_400_000;

const word = (
  id: string,
  target: string,
  base: string[],
  more: { retired?: boolean; targetAlt?: string[]; reading?: string } = {},
) => ({ id, kind: "word", target, base, tier: 1, ...more });

const packOf = (
  words: ReturnType<typeof word>[],
  phrases: ReturnType<typeof word>[] = [],
) =>
  ({
    meta: {
      target: { code: "ja", script: "japanese" },
      base: { code: "en", script: "latin" },
    },
    matching: {
      caseInsensitive: true,
      ignoreDiacritics: true,
      ignoreWordClassMarkers: { en: ["to"] },
    },
    words,
    gaps: [],
    grammar: [{ id: "g", kind: "grammar", target: "을", base: "object" }],
    phrases: phrases.map((p) => ({ ...p, kind: "phrase" })),
  }) as unknown as LanguagePack;

const PACK = packOf([
  word("win", "이기다", ["to win", "to beat (someone)"]),
  word("lose", "지다", ["to lose"]),
  word("eat", "먹다", ["to eat"]),
  word("drink", "마시다", ["to drink"]),
  word("old", "낡다", ["old"], { retired: true }),
  word("lose2", "잃다", ["to lose"]),
]);

/** A wrong answer to `itemId`, `daysAgo` days ago, in Word Strike. */
const miss = (
  itemId: string,
  given: string | null,
  promptKind: PromptKind,
  daysAgo = 1,
  more: Partial<MixRow> = {},
): MixRow => ({
  itemId,
  promptKind,
  outcome: "wrong" satisfies Reason,
  given,
  at: new Date(NOW.getTime() - daysAgo * DAY),
  minigameId: "word-strike",
  ...more,
});

describe("mixedUpPairs", () => {
  it("counts a wrong answer that is another word's, on the side answered in", () => {
    const rows = [
      miss("win", "지다", "toTarget"),
      miss("win", "to lose", "toBase"),
    ];

    assert.deepEqual(mixedUpPairs(PACK, rows, NOW), [
      { itemIds: ["win", "lose"], times: 2 },
    ]);
  });

  it("counts both ways round towards one pair, in pack order", () => {
    const rows = [
      miss("lose", "이기다", "toTarget"),
      miss("win", "지다", "matchToTarget"),
    ];

    assert.deepEqual(mixedUpPairs(PACK, rows, NOW), [
      { itemIds: ["win", "lose"], times: 2 },
    ]);
  });

  it("needs 2 mix-ups for a pair", () => {
    assert.deepEqual(
      mixedUpPairs(PACK, [miss("win", "지다", "toTarget")], NOW),
      [],
    );
  });

  it("leaves out an answer no other word accepts, the wrong side's, and no answer", () => {
    const rows = [
      miss("win", "바나나", "toTarget"),
      miss("win", "바나나", "toTarget"),
      // A meaning typed where the target word was asked for.
      miss("win", "to lose", "toTarget"),
      miss("win", "to lose", "matchToTarget"),
      miss("win", null, "toBase"),
      miss("win", null, "toBase"),
    ];

    assert.deepEqual(mixedUpPairs(PACK, rows, NOW), []);
  });

  it("ignores case, accents and a meaning's bracket", async () => {
    const fr = await loadPack("fr-en");
    const rows = [
      miss("le-chien.dog", "LE CAFE", "toTarget"),
      miss("le-chien.dog", " Le Café ", "toTarget"),
    ];

    assert.deepEqual(mixedUpPairs(fr, rows, NOW), [
      { itemIds: ["le-chien.dog", "le-café.coffee"], times: 2 },
    ]);
    assert.deepEqual(
      mixedUpPairs(
        PACK,
        [miss("eat", "To Beat", "toBase"), miss("eat", "to beat", "toBase")],
        NOW,
      ),
      [{ itemIds: ["win", "eat"], times: 2 }],
    );
  });

  it('matches a given answer as the game accepts it: a dropped "to", and a bracket given or left off', async () => {
    const ko = await loadPack("ko-en");
    const rows = [
      miss("이기다.win", "lose", "toBase"),
      miss("이기다.win", "Lose (an item)", "toBase"),
    ];

    assert.deepEqual(mixedUpPairs(ko, rows, NOW), [
      { itemIds: ["잃다.lose", "이기다.win"], times: 2 },
    ]);
  });

  it("matches a given answer with its article dropped, elided ones too", async () => {
    const fr = await loadPack("fr-en");
    const rows = [
      miss("le-chien.dog", "chose", "toTarget"),
      miss("le-chien.dog", "Chose", "toTarget"),
      miss("le-chien.dog", "été", "toTarget"),
      miss("le-chien.dog", "ete", "toTarget"),
    ];

    assert.deepEqual(
      mixedUpPairs(fr, rows, NOW).map((p) => p.itemIds),
      [
        ["l'été.summer", "le-chien.dog"],
        ["la-chose.thing", "le-chien.dog"],
      ],
    );
  });

  it("matches a word's other spellings and its reading in the target's script", () => {
    const pack = packOf([
      word("a", "猫", ["cat"], { targetAlt: ["ネコ"], reading: "ねこ" }),
      word("b", "犬", ["dog"]),
    ]);
    const rows = [miss("b", "ネコ", "toTarget"), miss("b", "ねこ", "toTarget")];

    assert.deepEqual(mixedUpPairs(pack, rows, NOW), [
      { itemIds: ["a", "b"], times: 2 },
    ]);
  });

  it("gives an answer several words accept to the first other one in pack order", () => {
    const rows = [
      miss("eat", "to lose", "toBase"),
      miss("eat", "to lose", "toBase"),
      // `lose` is the first that accepts it, but it is the word asked.
      miss("lose", "to lose", "toBase"),
      miss("lose", "to lose", "toBase"),
    ];

    assert.deepEqual(mixedUpPairs(PACK, rows, NOW), [
      { itemIds: ["lose", "eat"], times: 2 },
      { itemIds: ["lose", "lose2"], times: 2 },
    ]);
  });

  it("never counts a timeout, a right answer, a retired word, a grammar point, a gap, Typing race or flashcards", () => {
    const twice = (r: MixRow) => [r, r];
    const rows = [
      ...twice(miss("win", "지다", "toTarget", 1, { outcome: "timeout" })),
      ...twice(miss("win", "지다", "toTarget", 1, { outcome: "correct" })),
      ...twice(miss("win", "낡다", "toTarget")),
      ...twice(miss("old", "지다", "toTarget")),
      ...twice(miss("g", "지다", "toTarget")),
      ...twice(miss("win", "지다", "gap")),
      ...twice(miss("win", "지다", "typing")),
      ...twice(
        miss("win", "지다", "toTarget", 1, { minigameId: FLASHCARDS_ID }),
      ),
    ];

    assert.deepEqual(mixedUpPairs(PACK, rows, NOW), []);
  });

  it("reads only the last 30 days", () => {
    const rows = [
      miss("win", "지다", "toTarget", 29),
      miss("win", "지다", "toTarget", 31),
    ];

    assert.deepEqual(mixedUpPairs(PACK, rows, NOW), []);
  });

  it("puts most times first, then the latest, then item id", () => {
    const rows = [
      // eat/drink: 2, latest 1 day ago.
      miss("eat", "마시다", "toTarget", 3),
      miss("drink", "먹다", "toTarget", 1),
      // win/lose: 3, latest 5 days ago.
      ...[5, 6, 7].map((d) => miss("win", "지다", "toTarget", d)),
      // win/eat and win/drink: 2 each, both latest 2 days ago.
      miss("win", "마시다", "toTarget", 2),
      miss("win", "마시다", "toTarget", 2),
      miss("win", "먹다", "toTarget", 2),
      miss("win", "먹다", "toTarget", 2),
    ];

    assert.deepEqual(
      mixedUpPairs(PACK, rows, NOW).map((p) => p.itemIds),
      [
        ["win", "lose"],
        ["eat", "drink"],
        ["win", "drink"],
        ["win", "eat"],
      ],
    );
  });

  it("counts a mix-up with a phrase asked", () => {
    const pack = packOf(
      [word("hello", "안녕", ["hello"])],
      [word("thanks", "고마워", ["thanks"])],
    );
    const rows = [
      miss("thanks", "안녕", "toTarget"),
      miss("thanks", "안녕", "toTarget"),
    ];

    assert.deepEqual(mixedUpPairs(pack, rows, NOW), [
      { itemIds: ["hello", "thanks"], times: 2 },
    ]);
  });
});

describe("mixedUpIds", () => {
  it("lists every mixed-up word once, worst pair first", () => {
    const rows = [
      ...[1, 2, 3].map((d) => miss("win", "지다", "toTarget", d)),
      miss("eat", "이기다", "toTarget"),
      miss("eat", "이기다", "toTarget"),
    ];

    assert.deepEqual(mixedUpIds(PACK, rows, NOW), ["win", "lose", "eat"]);
  });

  it("holds at most a linked deck's words", () => {
    const words = Array.from({ length: 120 }, (_, i) =>
      word(`w${String(i)}`, `t${String(i)}`, [`m${String(i)}`]),
    );
    const pack = packOf(words);
    // Each word answered twice with the next one's target word.
    const rows = words.flatMap((w, i) => {
      const next = words.at(i + 1);

      return next
        ? [
            miss(w.id, next.target, "toTarget"),
            miss(w.id, next.target, "toTarget"),
          ]
        : [];
    });

    assert.equal(mixedUpIds(pack, rows, NOW).length, STUDY.missedMax);
  });
});
