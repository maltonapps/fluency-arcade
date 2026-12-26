/**
 * Unit tests for Avalanche run's gap: how far ahead of the snow wave Stik
 * is, from the words typed against the pace, and when it caught him.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  avalancheAt,
  avalanchePace,
  inDanger,
  leadPips,
  runChase,
  sledPose,
  streakOf,
} from "./avalanche.ts";

/** A run that started at 1000 ms with these words counted. */
const run = (words: { right: boolean; endedAt: number }[] = []) => ({
  startedAt: 1000,
  counted: words.map((w, word) => ({ ...w, word, part: 0 })),
});

describe("avalancheAt", () => {
  it("starts with Stik a full lead ahead", () => {
    assert.deepEqual(avalancheAt(run(), 30, 1000), {
      lead: 1,
      caughtAt: null,
      checkpoint: 0,
    });
  });

  it("closes the gap at the pace while nothing is typed", () => {
    // 30 WPM is a word every 2 s: after 6 s the wave is 3 of 6 words closer.
    assert.equal(avalancheAt(run(), 30, 7000).lead, 0.5);
  });

  it("pulls Stik a word ahead for each word typed right, not for a wrong one", () => {
    // At 7 s the wave has gained 3 words; two right words win back 2.
    const done = [
      { right: true, endedAt: 5000 },
      { right: false, endedAt: 6000 },
      { right: true, endedAt: 6500 },
    ];

    assert.equal(avalancheAt(run(done), 30, 7000).lead, 5 / 6);
  });

  it("never lets Stik get further ahead than his full lead", () => {
    const done = [
      { right: true, endedAt: 1500 },
      { right: true, endedAt: 2000 },
      { right: true, endedAt: 2500 },
    ];

    // Each word lands while he is under half a word short of full: back to 1.
    assert.equal(avalancheAt(run(done), 30, 2500).lead, 1);
  });

  it("catches him once when the wave reaches him, and he stays caught", () => {
    // 6 words at 30 WPM is 12 s: caught at 13 000 ms, and a word typed right
    // after it pulls him nowhere.
    const later = run([{ right: true, endedAt: 14_000 }]);

    assert.deepEqual(avalancheAt(run(), 30, 13_000), {
      lead: 0,
      caughtAt: 13_000,
      checkpoint: 0,
    });
    assert.deepEqual(avalancheAt(later, 30, 15_000), {
      lead: 0,
      caughtAt: 13_000,
      checkpoint: 0,
    });
  });

  it("never catches him at a pace of 0", () => {
    assert.equal(avalancheAt(run(), 0, 61_000).caughtAt, null);
  });

  it("passes a checkpoint every 20 s for as long as the run lasts", () => {
    const at = (ms: number) => avalancheAt(run(), 0, 1000 + ms).checkpoint;

    assert.deepEqual(
      [at(19_999), at(20_000), at(40_000), at(60_000), at(80_000), at(200_000)],
      [0, 1, 2, 3, 4, 10],
    );
  });

  it("speeds the wave up a fifth of the pace at each checkpoint", () => {
    // At 6 WPM the wave gains 0.1 words a second; 0.12 past 0:40 and 0.14
    // past 0:20 on the clock.
    const gained = (from: number, to: number) =>
      Math.round(
        (avalancheAt(run(), 6, 1000 + from).lead -
          avalancheAt(run(), 6, 1000 + to).lead) *
          6 *
          100,
      ) / 100;

    assert.deepEqual(
      [gained(10_000, 11_000), gained(30_000, 31_000), gained(50_000, 51_000)],
      [0.1, 0.12, 0.14],
    );
  });

  it("keeps speeding the wave up past 1:00", () => {
    // At 0.6 WPM the wave gains 0.01 words a second, a fifth more each
    // checkpoint: 0.016 past the third (1:00) and 0.02 past the fifth (1:40).
    const gained = (from: number) =>
      Math.round(
        (avalancheAt(run(), 0.6, 1000 + from).lead -
          avalancheAt(run(), 0.6, 1000 + from + 1000).lead) *
          6 *
          1000,
      ) / 1000;

    assert.deepEqual([gained(70_000), gained(110_000)], [0.016, 0.02]);
  });
});

describe("avalanchePace", () => {
  it("is a share of the account's best WPM for the pack by difficulty: 70%, 85%, 100%", () => {
    assert.deepEqual(
      [
        avalanchePace(40, "easy"),
        avalanchePace(40, "normal"),
        avalanchePace(40, "hard"),
      ],
      [28, 34, 40],
    );
  });

  it("is a set pace by difficulty for a guest or a first run", () => {
    assert.deepEqual(
      [
        avalanchePace(null, "easy"),
        avalanchePace(null, "normal"),
        avalanchePace(0, "hard"),
      ],
      [12, 15, 22],
    );
  });
});

describe("runChase", () => {
  it("chases at NORMAL's share of the account's best when the run started, or the set pace", () => {
    // A best of 40 on NORMAL races 34 WPM: 6 words caught 10.6 s after GO; at the normal set pace of 15 WPM, 23.3 s, a fifth faster from 20 s.
    const caughtAt = (bestAtStart: number | null) =>
      Math.round(
        runChase({ ...run(), bestAtStart }, "normal", 30_000).caughtAt ?? 0,
      );

    assert.deepEqual([caughtAt(40), caughtAt(null)], [11_588, 24_333]);
  });
});

describe("sledPose", () => {
  const sled = (
    done: { right: boolean; endedAt: number }[],
    typed = "",
    caughtAt: number | null = null,
  ) => ({
    race: {
      ...run(done),
      done: done.map((d) => ({ ...d, typed: "", startedAt: d.endedAt })),
      words: ["sol", "reloj"].map((text, piece) => ({
        text,
        parts: [text],
        piece,
      })),
      typed,
      composing: "",
    },
    caughtAt,
  });

  it("rides while nothing has happened", () => {
    const { race, caughtAt } = sled([]);

    assert.equal(sledPose(race, caughtAt, 2000), "ride");
  });

  it("throws his arms up just after a word typed right, then rides on", () => {
    const { race, caughtAt } = sled([{ right: true, endedAt: 2000 }]);

    assert.equal(sledPose(race, caughtAt, 2300), "cheer");
    assert.equal(sledPose(race, caughtAt, 2600), "ride");
  });

  it("stumbles while the word being typed has a wrong letter", () => {
    const { race, caughtAt } = sled([{ right: true, endedAt: 2000 }], "rex");

    assert.equal(sledPose(race, caughtAt, 2100), "stumble");
  });

  it("stumbles just after a wrong word too", () => {
    const { race, caughtAt } = sled([{ right: false, endedAt: 2000 }]);

    assert.equal(sledPose(race, caughtAt, 2300), "stumble");
  });

  it("tumbles once caught", () => {
    const { race, caughtAt } = sled([], "", 5000);

    assert.equal(sledPose(race, caughtAt, 4900), "ride");
    assert.equal(sledPose(race, caughtAt, 5100), "tumble");
    assert.equal(sledPose(race, caughtAt, 7000), "tumble");
  });
});

describe("leadPips", () => {
  it("lights a pip for each word of lead, rounded up, so the last goes out as the wave reaches him", () => {
    assert.equal(leadPips({ lead: 1 }), 6);
    assert.equal(leadPips({ lead: 2 / 6 }), 2);
    assert.equal(leadPips({ lead: 2.1 / 6 }), 3);
    assert.equal(leadPips({ lead: 0.01 }), 1);
    assert.equal(leadPips({ lead: 0 }), 0);
  });
});

describe("inDanger", () => {
  it("is the snow 2 words behind or closer, until it has caught him", () => {
    assert.equal(inDanger({ lead: 3 / 6, caughtAt: null }), false);
    assert.equal(inDanger({ lead: 2 / 6, caughtAt: null }), true);
    assert.equal(inDanger({ lead: 0.05, caughtAt: null }), true);
    assert.equal(inDanger({ lead: 0, caughtAt: 5000 }), false);
  });
});

describe("streakOf", () => {
  const words = (...right: boolean[]) => right.map((r) => ({ right: r }));

  it("counts the words typed right in a row up to the last one finished", () => {
    assert.equal(streakOf(words()), 0);
    assert.equal(streakOf(words(true, true)), 2);
    assert.equal(streakOf(words(true, false, true, true, true)), 3);
    assert.equal(streakOf(words(true, true, false)), 0);
  });
});
