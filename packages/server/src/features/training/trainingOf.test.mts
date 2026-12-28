/**
 * Unit tests for today's training of an account (#1436): what the start
 * screen shows and what START deals, with the reads stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { DuelRecord } from "@fluency-arcade/core/features/duel/duelSchema";
import type {
  TrainingMixes,
  TrainingSet,
} from "@fluency-arcade/core/features/training/training";

import {
  finishedSetOf,
  startTrainingOf,
  type TrainingDeps,
  trainingOf,
  trainingTodayOf,
} from "./trainingOf.ts";

const NOW = new Date("2026-12-27T23:58:00Z");
const TODAY = "2026-12-27";

const set = (id: string, right: string[] | null = null): TrainingSet => ({
  reason: { kind: "due" },
  game: "multiple-choice",
  direction: null,
  itemIds: [id],
  ms: 1000,
  right,
});

/** What each word level would be dealt. */
const MIXES: TrainingMixes = {
  1: [set("mix"), set("new1")],
  2: [set("mix"), set("new2")],
  3: [set("mix"), set("new3")],
};

/** An account's trainings by pack and day, in place of the table. */
function account({
  premium = false,
  kept = {},
  mixes = MIXES,
}: {
  premium?: boolean;
  kept?: Record<string, TrainingSet[]>;
  mixes?: TrainingMixes;
} = {}) {
  const rows = new Map(Object.entries(kept));
  const deps: TrainingDeps = {
    readSets: (_user, packId, day) =>
      Promise.resolve(rows.get(`${packId} ${day}`) ?? null),
    readTrained: () => Promise.resolve(rows.size > 0),
    readPremium: () => Promise.resolve({ onSale: true, premium }),
    readMixes: () => Promise.resolve(mixes),
    keep: (_user, packId, { day, sets }, onlyFirst) => {
      const key = `${packId} ${day}`;

      if (!rows.has(key) && !(onlyFirst && rows.size > 0)) {
        rows.set(key, sets);
      }

      return Promise.resolve();
    },
  };

  return { deps, rows };
}

const start = (deps: TrainingDeps, input: unknown, now = NOW) =>
  startTrainingOf(deps, "u1", input, now);
const input = { packId: "es-en", level: 1 };

describe("trainingOf", () => {
  it("shows a free player their first training, open", async () => {
    const { deps } = account();

    assert.deepEqual(await trainingOf(deps, "u1", "es-en", NOW), {
      day: TODAY,
      open: true,
      kept: null,
      mixes: MIXES,
    });
  });

  it("shows a free player's next one with its real mix, locked", async () => {
    const { deps } = account({ kept: { "es-en 2026-12-26": [set("x", [])] } });
    const view = await trainingOf(deps, "u1", "es-en", NOW);

    assert.equal(view.open, false);
    assert.deepEqual(view.mixes, MIXES);
  });

  it("keeps the sets as dealt for the rest of the day, open to finish", async () => {
    const dealt = [set("a", ["a"]), set("b")];
    const { deps } = account({ kept: { [`es-en ${TODAY}`]: dealt } });
    const view = await trainingOf(deps, "u1", "es-en", NOW);

    assert.equal(view.open, true);
    assert.deepEqual(view.kept, dealt);
    assert.equal(view.mixes, null);
  });
});

describe("trainingTodayOf", () => {
  const today = (deps: TrainingDeps) =>
    trainingTodayOf(deps, "u1", "es-en", NOW);
  const noMix = {
    readMixes: () => assert.fail("the hub works out no sets"),
  };

  it("is open for a free player's first training, and locked after it", async () => {
    const first = account();
    const next = account({ kept: { "es-en 2026-12-26": [set("x", [])] } });

    assert.deepEqual(await today({ ...first.deps, ...noMix }), {
      day: TODAY,
      done: false,
      locked: false,
    });
    assert.deepEqual(await today({ ...next.deps, ...noMix }), {
      day: TODAY,
      done: false,
      locked: true,
    });
  });

  it("is done once every set is finished, not part way", async () => {
    const kept = (...sets: TrainingSet[]) =>
      account({ premium: true, kept: { [`es-en ${TODAY}`]: sets } }).deps;

    assert.equal((await today(kept(set("a", ["a"]), set("b")))).done, false);
    assert.equal((await today(kept(set("a", ["a"]), set("b", [])))).done, true);
  });
});

describe("startTrainingOf", () => {
  it("deals and keeps today's sets, and gives the same ones when asked again", async () => {
    const { deps, rows } = account();
    const dealt = await start(deps, input);

    assert.deepEqual(dealt, { day: TODAY, sets: MIXES[1] });
    assert.deepEqual([...rows.keys()], [`es-en ${TODAY}`]);
    assert.deepEqual(
      await start(
        { ...deps, readMixes: () => assert.fail("dealt twice") },
        input,
      ),
      dealt,
    );
  });

  it("refuses a free player's second, in another pack or on another day", async () => {
    const { deps, rows } = account();

    await start(deps, input);

    assert.equal(await start(deps, { ...input, packId: "ko-en" }), null);
    assert.equal(
      await start(deps, input, new Date("2026-12-28T00:01:00Z")),
      null,
    );
    assert.equal(rows.size, 1);
  });

  it("deals premium one for each pack and UTC day", async () => {
    const { deps, rows } = account({ premium: true });

    await start(deps, input);
    await start(deps, { ...input, packId: "ko-en" });
    await start(deps, input, new Date("2026-12-28T00:01:00Z"));

    assert.deepEqual(
      [...rows.keys()],
      [`es-en ${TODAY}`, `ko-en ${TODAY}`, "es-en 2026-12-28"],
    );
  });

  it("gives a free player nothing when another first training got in before it", async () => {
    const { deps } = account({ kept: { "ko-en 2026-12-27": [set("x")] } });

    // Read just before the other one was kept.
    assert.equal(
      await start(
        { ...deps, readTrained: () => Promise.resolve(false) },
        input,
      ),
      null,
    );
  });

  it("deals what the start screen showed at the level sent", async () => {
    const { deps } = account();
    const shown = await trainingOf(deps, "u1", "es-en", NOW);

    assert.deepEqual(
      (await start(deps, { ...input, level: 3 }))?.sets,
      shown.mixes?.[3],
    );
  });

  it("deals nothing while premium isn't on sale", async () => {
    const { deps, rows } = account();
    const off = {
      ...deps,
      readPremium: () => Promise.resolve({ onSale: false, premium: false }),
    };

    assert.equal(await start(off, input), null);
    assert.equal(rows.size, 0);
  });

  it("refuses a pack or level that isn't one, and keeps no empty training", async () => {
    const { deps, rows } = account();
    const none = account({ mixes: { 1: [], 2: [], 3: [] } });

    assert.equal(await start(deps, { packId: "xx", level: 1 }), null);
    assert.equal(await start(deps, { packId: "es-en", level: 4 }), null);
    assert.equal(await start(deps, null), null);
    assert.equal(await start(none.deps, input), null);
    assert.equal(rows.size + none.rows.size, 0);
  });
});

describe("finishedSetOf", () => {
  const AFTER_MIDNIGHT = new Date("2026-12-28T00:01:00Z");

  /** The duel that plays the day's first set, "mix", to its end. */
  const played = (day: string, over: Partial<DuelRecord> = {}): DuelRecord => ({
    id: "5b0c8f7e-3c1a-4d2b-9f6e-1a2b3c4d5e6f",
    packId: "es-en",
    minigameId: "multiple-choice",
    direction: null,
    mode: "solo",
    score: 10,
    stageReached: 1,
    durationMs: 5000,
    training: { day, set: 0 },
    rounds: [
      {
        itemId: "mix",
        promptId: "mix.toTarget",
        promptKind: "toTarget",
        outcome: "correct",
        given: "mix",
        answerMs: 1200,
        stage: 1,
        atMs: 1500,
      },
    ],
    ...over,
  });

  it("finishes a set dealt before midnight under its own day, and the new day still deals its own", async () => {
    const { deps, rows } = account({ premium: true });

    await start(deps, input);
    // The player passes midnight with the set on, then finishes it.
    assert.deepEqual(await finishedSetOf(deps, "u1", played(TODAY)), {
      day: TODAY,
      place: 0,
      right: ["mix"],
    });

    const next = await trainingOf(deps, "u1", "es-en", AFTER_MIDNIGHT);

    assert.equal(next.kept, null);
    assert.equal((await start(deps, input, AFTER_MIDNIGHT))?.day, "2026-12-28");
    assert.deepEqual([...rows.keys()], [`es-en ${TODAY}`, "es-en 2026-12-28"]);
    // Both days have one now: the late finish is still the first day's.
    assert.equal((await finishedSetOf(deps, "u1", played(TODAY)))?.day, TODAY);
  });

  it("finishes nothing for a duel of no training, another game, or a day never dealt", async () => {
    const { deps } = account();

    await start(deps, input);

    for (const duel of [
      played(TODAY, { training: null }),
      played(TODAY, { minigameId: "gap-guard" }),
      played("2026-12-26"),
    ]) {
      assert.equal(await finishedSetOf(deps, "u1", duel), null);
    }
  });
});
