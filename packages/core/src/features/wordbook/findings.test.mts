/**
 * Unit tests for the Progress page's findings (#1414): what TROUBLE WORDS
 * and WEAK SPOTS show, and when each card is left out.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { loadPack } from "../../packs/index.ts";
import { findingsOf, foundPack } from "./findings.ts";
import type { FocusToday } from "./wordbook.ts";

const pack = await loadPack("ko-en");
const [a, b] = pack.words;
const GONE = "word.not-in-this-pack";

/** An account's read with nothing found, and `found` over it. */
const today = (found: Partial<FocusToday> = {}): FocusToday => ({
  due: [],
  answerMs: 5_000,
  trouble: [],
  weakTopic: null,
  weakWay: null,
  mixedUp: null,
  slow: null,
  ...found,
});

const missed = (itemId: string) => ({
  itemId,
  right: 1,
  total: 5,
  missedLast: 3,
});

describe("findingsOf", () => {
  it("has neither card for a new account or one with nothing found", () => {
    const none = { trouble: [], spots: null };

    assert.deepEqual(findingsOf(pack, null), none);
    assert.deepEqual(findingsOf(pack, today()), none);
  });

  it("has TROUBLE WORDS alone when no weak spot was found", () => {
    assert.deepEqual(findingsOf(pack, today({ trouble: [missed(a.id)] })), {
      trouble: [missed(a.id)],
      spots: null,
    });
  });

  it("has WEAK SPOTS for any one part, the others null", () => {
    const none = { weakTopic: null, weakWay: null, mixedUp: null, slow: null };

    for (const part of [
      { weakTopic: { topic: "food" as const, solid: 1, total: 40 } },
      { weakWay: { way: "typing" as const, right: 50, rest: 90 } },
      { mixedUp: { itemIds: [a.id, b.id] as const, times: 4 } },
      { slow: { count: 2, slowest: { itemId: a.id, typicalMs: 5_000 } } },
    ]) {
      assert.deepEqual(findingsOf(pack, today(part)), {
        trouble: [],
        spots: { ...none, ...part },
      });
    }
  });

  it("leaves out what names an item this pack doesn't have, as a phone app older than the server's pack reads", () => {
    assert.deepEqual(
      findingsOf(
        pack,
        today({
          trouble: [missed(GONE), missed(b.id)],
          mixedUp: { itemIds: [a.id, GONE], times: 4 },
          slow: { count: 2, slowest: { itemId: GONE, typicalMs: 5_000 } },
        }),
      ),
      { trouble: [missed(b.id)], spots: null },
    );
  });
});

describe("findingsOf for a free account", () => {
  it("keeps the first trouble word and says what is locked", () => {
    const locked = { trouble: 3, spots: ["weakTopic" as const] };

    assert.deepEqual(
      findingsOf(pack, today({ trouble: [missed(a.id)], locked })),
      { trouble: [missed(a.id)], spots: null, locked },
    );
  });
});

describe("foundPack", () => {
  const found = findingsOf(
    pack,
    today({
      trouble: [missed(a.id), missed(b.id)],
      mixedUp: { itemIds: [a.id, b.id], times: 4 },
      slow: {
        count: 2,
        slowest: { itemId: pack.words[2].id, typicalMs: 5_000 },
      },
    }),
  );

  it("has every item the findings name, once each, and the pack's own facts", () => {
    const { items, meta } = foundPack(pack, found);

    assert.deepEqual(
      items.map((i) => i.id),
      [a.id, b.id, pack.words[2].id],
    );
    assert.deepEqual(meta, pack.meta);
  });

  it("carries none of the pack's words or gaps, so a page can be sent it", () => {
    const { items, ...shell } = foundPack(
      pack,
      findingsOf(pack, today({ trouble: [missed(a.id)] })),
    );

    assert.equal(items.length, 1);
    assert.ok(JSON.stringify(shell).length < 20_000);
    assert.ok(!("words" in shell) && !("gaps" in shell));
  });
});
