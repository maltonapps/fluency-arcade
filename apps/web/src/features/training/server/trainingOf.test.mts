/**
 * Unit tests for today's training of an account (#1436): what the start
 * screen shows and what START deals, with the reads stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { TrainingSet } from "@fluency-arcade/core/features/training/training";

import {
  startTrainingOf,
  type TrainingDeps,
  trainingOf,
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

/** An account's trainings by pack and day, in place of the table. */
function account({
  premium = false,
  kept = {},
  mix = [set("mix")],
}: {
  premium?: boolean;
  kept?: Record<string, TrainingSet[]>;
  mix?: TrainingSet[];
} = {}) {
  const rows = new Map(Object.entries(kept));
  const deps: TrainingDeps = {
    readSets: (_user, packId, day) =>
      Promise.resolve(rows.get(`${packId} ${day}`) ?? null),
    readTrained: () => Promise.resolve(rows.size > 0),
    readPremium: () => Promise.resolve({ onSale: true, premium }),
    readMix: () => Promise.resolve(mix),
    readNewWords: (_user, _pack, level) =>
      Promise.resolve([set(`new${String(level)}`)]),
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
      sets: [set("mix")],
      newWords: null,
    });
  });

  it("shows a free player's next one with its real mix, locked", async () => {
    const { deps } = account({ kept: { "es-en 2026-12-26": [set("x", [])] } });
    const view = await trainingOf(deps, "u1", "es-en", NOW);

    assert.equal(view.open, false);
    assert.deepEqual(view.sets, [set("mix")]);
  });

  it("keeps the sets as dealt for the rest of the day, open to finish", async () => {
    const dealt = [set("a", ["a"]), set("b")];
    const { deps } = account({ kept: { [`es-en ${TODAY}`]: dealt } });
    const view = await trainingOf(deps, "u1", "es-en", NOW);

    assert.equal(view.open, true);
    assert.deepEqual(view.sets, dealt);
  });

  it("offers new words at every word level when there is nothing to train", async () => {
    const { deps } = account({ mix: [] });
    const view = await trainingOf(deps, "u1", "es-en", NOW);

    assert.deepEqual(view.sets, []);
    assert.deepEqual(view.newWords?.[2], [set("new2")]);
  });
});

describe("startTrainingOf", () => {
  it("deals and keeps today's sets, and gives the same ones when asked again", async () => {
    const { deps, rows } = account();
    const dealt = await start(deps, input);

    assert.deepEqual(dealt, { day: TODAY, sets: [set("mix")] });
    assert.deepEqual([...rows.keys()], [`es-en ${TODAY}`]);
    assert.deepEqual(
      await start(
        { ...deps, readMix: () => assert.fail("dealt twice") },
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

  it("deals new words at the level sent when there is nothing to train", async () => {
    const { deps } = account({ mix: [] });

    assert.deepEqual((await start(deps, { ...input, level: 3 }))?.sets, [
      set("new3"),
    ]);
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
    const { deps, rows } = account({ mix: [] });
    const none = { ...deps, readNewWords: () => Promise.resolve([]) };

    assert.equal(await start(deps, { packId: "xx", level: 1 }), null);
    assert.equal(await start(deps, { packId: "es-en", level: 4 }), null);
    assert.equal(await start(deps, null), null);
    assert.equal(await start(none, input), null);
    assert.equal(rows.size, 0);
  });
});
