/**
 * Unit tests for an Avalanche run's draw in the app: the account's missed
 * items worked in early, on the Spanish pack's EASY pool.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { offeredGrammar } from "@fluency-arcade/core/game/minigames/shared/grammarGaps";
import {
  type RaceDraw,
  racePool,
} from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import { MISSED_EVERY } from "@fluency-arcade/core/lib/random";
import { loadPack } from "@fluency-arcade/core/packs/index";

import { raceDraw } from "./raceRun.ts";

const pack = await loadPack("es-en");
const opts = { difficulty: "easy", arcade: { book: null, level: 1 } } as const;
const pool = racePool(pack, opts);
const firstItems = (draw: RaceDraw, n: number) =>
  Array.from({ length: n }, () => draw.next().itemId);

describe("raceDraw", () => {
  it("works the account's missed items in the run's pool in early, one in each block of pieces", () => {
    const missed = [...new Set(pool.map((piece) => piece.itemId))].slice(-2);
    const first = firstItems(
      raceDraw(pack, opts, [...missed, "not-in-the-pool"]),
      MISSED_EVERY * 2,
    );

    assert.deepEqual(
      [...new Set(first.filter((id) => missed.includes(id)))].sort(),
      [...missed].sort(),
    );
    assert.equal(
      first.slice(0, MISSED_EVERY).filter((id) => missed.includes(id)).length,
      1,
    );
  });

  it("deals a plain shuffle of the pool with no missed items or before they are read", () => {
    for (const missed of [[], undefined]) {
      const first = firstItems(raceDraw(pack, opts, missed), pool.length);

      assert.deepEqual(
        [...first].sort(),
        pool.map((piece) => piece.itemId).sort(),
      );
    }
  });

  it("deals only a grammar point's own sentences when the run is for one", () => {
    const point = offeredGrammar(pack)[0];
    const own = racePool(pack, { ...opts, grammar: point.id });
    const first = firstItems(
      raceDraw(pack, { ...opts, grammar: point.id }, undefined),
      own.length,
    );

    assert.ok(own.length < pool.length);
    assert.deepEqual([...first].sort(), own.map((p) => p.itemId).sort());
  });
});
