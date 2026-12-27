/**
 * Unit tests for daily training's mix (#1436): each set, a word in two sets,
 * sets too small for their game, nothing to train, and every pack.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PRACTICE_MIN_MISSED } from "../../config/game.ts";
import { TRAINING } from "../../config/training.ts";
import type { TimedAnswerRow } from "../../game/fsrs/dueCards.ts";
import { gapsByItem } from "../../game/minigames/gap-guard/gapGuardRounds.ts";
import {
  answerKeys,
  sameAnswer,
  shareAnswer,
} from "../../game/minigames/shared/sameAnswer.ts";
import { inTopic } from "../../game/minigames/shared/topicWords.ts";
import type { PromptKind, Reason } from "../../game/types.ts";
import {
  askableGaps,
  askableWords,
  findItem,
  listPacks,
  loadPack,
} from "../../packs/index.ts";
import type { TrainingSet } from "./training.ts";
import { type RecentAnswer, trainingMix } from "./trainingMix.ts";

const NOW = new Date("2026-12-27T12:00:00Z");
const DAY = 86_400_000;

const pack = await loadPack("es-en");
const words = askableWords(pack);
/** Words no two of which are one answer, so any of them fit a Matching pairs board. */
const apart = words.reduce<typeof words>(
  (kept, w) =>
    kept.length < 80 && !kept.some((k) => sameAnswer(pack, k, w))
      ? [...kept, w]
      : kept,
  [],
);
const ids = apart.map((w) => w.id);

type Answer = {
  kind?: PromptKind;
  outcome?: Reason;
  daysAgo?: number;
  ms?: number;
  game?: string;
};

const answer = (
  itemId: string,
  {
    kind = "toBase",
    outcome = "correct",
    daysAgo = 1,
    ms = 4350,
    game = "word-strike",
  }: Answer = {},
): RecentAnswer & TimedAnswerRow => ({
  itemId,
  promptKind: kind,
  outcome,
  answerMs: outcome === "timeout" ? null : ms,
  at: new Date(NOW.getTime() - daysAgo * DAY),
  minigameId: game,
  answerBy: "type",
  rating: null,
});

/** Right the last four days running: known, and not due. */
const known = (itemId: string, a: Answer = {}) =>
  [4, 3, 2, 1].map((daysAgo) => answer(itemId, { ...a, daysAgo }));

/** Missed three times, then right today: a trouble word that isn't due. */
const trouble = (itemId: string) => [
  ...[4, 3, 2].map((daysAgo) => answer(itemId, { outcome: "wrong", daysAgo })),
  answer(itemId, { daysAgo: 0.01 }),
];

const missed = (itemId: string, a: Answer = {}) =>
  answer(itemId, { outcome: "wrong", ...a });

const met = (rows: readonly TimedAnswerRow[]) =>
  new Set(rows.map((r) => r.itemId));

/** The mix at word level 1, with nothing answered but `rows`. */
const mix = (
  rows: (RecentAnswer & TimedAnswerRow)[],
  { answered = met(rows), level = 1 as const } = {},
) => trainingMix({ pack, rows, recent: rows, answered, now: NOW })[level];

const total = (sets: TrainingSet[]) => sets.reduce((sum, x) => sum + x.ms, 0);

const setOf = (sets: TrainingSet[], kind: TrainingSet["reason"]["kind"]) =>
  sets.find((s) => s.reason.kind === kind);

describe("trainingMix", () => {
  it("asks due words in Multiple choice, most at risk first", () => {
    const rows = [
      ...ids.slice(0, 4).map((id) => missed(id, { daysAgo: 3 })),
      missed(ids[4], { daysAgo: 1 }),
    ];
    const due = setOf(mix(rows), "due");

    assert.equal(due?.game, "multiple-choice");
    assert.equal(due.direction, null);
    // The latest missed leads.
    assert.equal(due.itemIds[0], ids[4]);
    assert.deepEqual([...due.itemIds].sort(), ids.slice(0, 5).sort());
  });

  it("asks trouble words in Matching pairs, worst first", () => {
    const worst = [missed(ids[5], { daysAgo: 5 }), ...trouble(ids[5])];
    const rows = [...ids.slice(0, 5).flatMap(trouble), ...worst];
    const sets = mix(rows);
    const set = setOf(sets, "trouble");

    assert.equal(set?.game, "matching-pairs");
    assert.equal(set.itemIds[0], ids[5]);
    assert.equal(set.itemIds.length, 6);
  });

  it("asks the weakest topic's words that aren't solid in Gap Guard", () => {
    const gaps = gapsByItem(askableGaps(pack));
    const food = inTopic(pack, "food", ids).slice(0, 3);
    const other = ids.filter((id) => !inTopic(pack, "food", [id]).length);
    const rows = [...food, ...other.slice(0, 3)].flatMap((id) =>
      known(id, { outcome: food.includes(id) ? "wrong" : "correct" }),
    );
    const set = setOf(mix(rows), "topic");

    assert.ok(set?.reason.kind === "topic");
    assert.equal(set.game, "gap-guard");
    assert.ok(set.itemIds.length >= PRACTICE_MIN_MISSED);
    assert.deepEqual(inTopic(pack, set.reason.topic, set.itemIds), set.itemIds);
    assert.ok(set.itemIds.every((id) => gaps.has(id)));
  });

  it("asks the weakest way in the game that asks that way, worst answered first", () => {
    const rows = [
      ...ids.slice(0, 20).map((id, i) =>
        answer(id, {
          kind: "toTarget",
          outcome: i === 7 ? "wrong" : "correct",
          daysAgo: 0.01,
        }),
      ),
      ...ids
        .slice(20, 25)
        .map((id) => missed(id, { kind: "toTarget", daysAgo: 0.01 })),
      ...ids.slice(30, 55).flatMap((id) => known(id)),
    ];
    const set = setOf(mix(rows), "way");

    assert.deepEqual(set?.reason, { kind: "way", way: "toTarget" });
    assert.equal(set.game, "word-strike");
    assert.equal(set.direction, "toTarget");
  });

  it("names the next weakest way when no drill asks the weakest", () => {
    const rows = [
      ...ids
        .slice(0, 25)
        .map((id) => missed(id, { kind: "toTarget", game: "listening" })),
      ...ids
        .slice(0, 25)
        .map((id, i) => answer(id, { outcome: i < 10 ? "correct" : "wrong" })),
      ...ids.slice(25, 75).flatMap((id) => known(id, { kind: "toTarget" })),
    ];

    assert.deepEqual(setOf(mix(rows), "way")?.reason, {
      kind: "way",
      way: "toBase",
    });
  });

  it("puts a word in one set only, the first that takes it", () => {
    // Missed three times and due: DUE's and TROUBLE WORDS' alike.
    const both = ids
      .slice(0, 5)
      .flatMap((id) => [3, 2, 1].map((daysAgo) => missed(id, { daysAgo })))
      .concat(ids.slice(0, 5).map((id) => missed(id, { daysAgo: 4 })));
    const sets = mix([...both, ...ids.slice(5, 11).flatMap(trouble)]);
    const all = sets.flatMap((s) => s.itemIds);

    assert.equal(new Set(all).size, all.length);
    assert.deepEqual(
      [...(setOf(sets, "due")?.itemIds ?? [])].sort(),
      ids.slice(0, 5).sort(),
    );
    assert.deepEqual(
      [...(setOf(sets, "trouble")?.itemIds ?? [])].sort(),
      ids.slice(5, 11).sort(),
    );
  });

  it("asks in Multiple choice the words Matching pairs can't tell apart", () => {
    const keys = words.map((w) => ({ id: w.id, keys: answerKeys(pack, w) }));
    const first = keys.find((a) =>
      keys.some((b) => a !== b && shareAnswer(a.keys, b.keys)),
    );
    const second = keys.find(
      (b) => first && first !== b && shareAnswer(first.keys, b.keys),
    );
    const twin = first && second && [first.id, second.id];

    assert.ok(twin);
    const others = apart
      .filter((w) =>
        twin.every((id) => {
          const item = words.find((x) => x.id === id);

          return item && w.id !== id && !sameAnswer(pack, w, item);
        }),
      )
      .slice(0, 3)
      .map((w) => w.id);
    const set = setOf(mix([...twin, ...others].flatMap(trouble)), "trouble");

    assert.equal(set?.game, "multiple-choice");
    assert.equal(set.itemIds.length, 5);
  });

  it("leaves out a set with too few words for any game, and gives its time to the others", () => {
    const few = mix([
      ...words.slice(100, 300).map((w) => missed(w.id)),
      ...ids.slice(0, 4).flatMap(trouble),
    ]);
    const time = few.reduce((sum, s) => sum + s.ms, 0);

    assert.equal(setOf(few, "trouble"), undefined);
    assert.ok(setOf(few, "due"));
    assert.ok(time > TRAINING.ms * 0.95 && time <= TRAINING.ms);
  });

  it("adds up to about 10 minutes at the player's own answer times", () => {
    const rows = (ms: number) =>
      words.slice(0, 300).map((w) => missed(w.id, { ms }));
    const quick = ids.slice(0, 3).map((id) => answer(id, { ms: 2350 }));
    const slow = ids.slice(0, 3).map((id) => answer(id, { ms: 9350 }));
    const asked = (sets: TrainingSet[]) =>
      sets.reduce((sum, s) => sum + s.itemIds.length, 0);
    const fast = mix([...rows(2000), ...quick]);
    const long = mix([...rows(2000), ...slow]);

    for (const sets of [fast, long]) {
      assert.ok(total(sets) <= TRAINING.ms);
      assert.ok(total(sets) > TRAINING.ms * 0.95);
    }

    // 3 s a round is 200 of them; 10 s is 60.
    assert.equal(asked(fast), 200);
    assert.equal(asked(long), 60);
  });

  it("leaves out items the pack no longer asks", () => {
    const rows = [
      ...ids.slice(0, 5).map((id) => missed(id)),
      missed("gone:word"),
    ];

    assert.ok(!mix(rows).some((s) => s.itemIds.includes("gone:word")));
  });
});

describe("NEW WORDS", () => {
  /** One run two days ago: 20 words, 5 of them missed. */
  const oneRun = words
    .slice(0, 20)
    .map((w, i) =>
      answer(w.id, { daysAgo: 2, outcome: i < 5 ? "wrong" : "correct" }),
    );

  it("is the only set with nothing to train, about 10 minutes of it", () => {
    const [set, ...rest] = mix([]);

    assert.deepEqual(rest, []);
    assert.deepEqual(set.reason, { kind: "new" });
    assert.equal(set.game, "multiple-choice");
    assert.ok(set.ms > TRAINING.ms * 0.95 && set.ms <= TRAINING.ms);
  });

  it("comes last and fills a short training, with words never answered and in no other set", () => {
    const sets = mix(oneRun);
    const added = sets.at(-1);
    const others = sets.slice(0, -1);

    assert.ok(others.length > 0);
    assert.deepEqual(added?.reason, { kind: "new" });
    assert.ok(total(sets) > TRAINING.ms * 0.95 && total(sets) <= TRAINING.ms);

    const taken = new Set([
      ...met(oneRun),
      ...others.flatMap((o) => o.itemIds),
    ]);

    assert.ok(!added.itemIds.some((id) => taken.has(id)));
  });

  it("stays out with room for fewer than 5 words", () => {
    const full = mix(words.slice(0, 300).map((w) => missed(w.id)));

    assert.ok(full.length < 4);
    assert.equal(setOf(full, "new"), undefined);
  });

  it("starts at the word level's tier, then goes up, and never asks a word answered in another game", () => {
    const answered = new Set([words.find((w) => w.tier === 2)?.id ?? ""]);
    const [set] = trainingMix({
      pack,
      rows: [],
      recent: [],
      answered,
      now: NOW,
    })[2];

    assert.ok(!set.itemIds.some((id) => answered.has(id)));
    assert.ok(
      set.itemIds.slice(0, 20).every((id) => {
        const item = findItem(pack, id);

        return item?.kind === "word" && item.tier === 2;
      }),
    );
  });

  it("asks as many as the player's own answer times leave room for", () => {
    // Each word right once: too few to be a set, and answers in one game only.
    const asked = (ms: number) => {
      const rows = words
        .filter((w) => !w.topics?.length)
        .slice(0, 3)
        .map((w) => answer(w.id, { ms }));

      return setOf(mix(rows), "new")?.itemIds.length;
    };

    // 3 s a round is 200 of them; 10 s is 60.
    assert.equal(asked(2350), 200);
    assert.equal(asked(9350), 60);
  });

  it("leaves nothing once every word was answered and none is due", () => {
    assert.deepEqual(
      mix([], { answered: new Set(words.map((w) => w.id)) }),
      [],
    );
  });
});

describe("the mix in every pack", () => {
  for (const { id } of listPacks()) {
    it(id, async () => {
      const p = await loadPack(id);
      const some = askableWords(p).slice(0, 60);
      const rows = some.flatMap((w, i) =>
        [3, 2, 1].map((daysAgo) =>
          i % 2
            ? missed(w.id, { daysAgo, kind: "toTarget" })
            : answer(w.id, { daysAgo }),
        ),
      );
      const sets = trainingMix({
        pack: p,
        rows,
        recent: rows,
        answered: met(rows),
        now: NOW,
      })[1];

      assert.ok(sets.length > 1);

      for (const s of sets) {
        assert.ok(s.itemIds.length >= PRACTICE_MIN_MISSED);
        assert.equal(s.right, null);
      }
    });

    it(`${id}: a short history still makes about 10 minutes, in four sets at most`, async () => {
      const p = await loadPack(id);

      for (const [runs, daysAgo] of [
        [1, 2],
        [3, 1],
      ]) {
        const rows = askableWords(p)
          .slice(0, runs * 20)
          .map((w, i) =>
            answer(w.id, { daysAgo, outcome: i % 4 ? "correct" : "wrong" }),
          );
        const mixes = trainingMix({
          pack: p,
          rows,
          recent: rows,
          answered: met(rows),
          now: NOW,
        });

        for (const sets of Object.values(mixes)) {
          assert.ok(sets.length <= 4);
          assert.ok(total(sets) > TRAINING.ms * 0.95);
          assert.ok(total(sets) <= TRAINING.ms);
          assert.equal(
            new Set(sets.flatMap((x) => x.itemIds)).size,
            sets.flatMap((x) => x.itemIds).length,
          );
        }
      }
    });
  }
});
