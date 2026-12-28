/**
 * Unit tests for reading the Progress route's JSON in the mobile app (#606):
 * the server's `Progress`, its days back as dates.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { progressFromJson } from "./progressJson.ts";

const figures = { right: 0.8, speedMs: 2400, tooSlow: 0.1 };
const answer = (series: Record<string, unknown> = {}) => ({
  series: {
    since: "2026-10-02T09:00:00.000Z",
    firstWeek: false,
    points: [
      { end: "2026-12-07T12:00:00.000Z", solid: 3, ...figures },
      {
        end: "2026-12-08T12:00:00.000Z",
        solid: 4,
        right: null,
        speedMs: null,
        tooSlow: null,
      },
    ],
    solid: 4,
    solidChange: 2,
    window: figures,
    before: { right: null, speedMs: null, tooSlow: null },
    ...series,
  },
  coverage: [{ tier: 1, size: 40, seen: 12, solid: 4 }],
});

/** The answer read, failing the test when it doesn't read. */
function read(v: unknown) {
  const progress = progressFromJson(v);

  assert.ok(progress);

  return progress;
}

describe("progressFromJson", () => {
  it("reads the series and coverage, its days as dates", () => {
    const progress = read(answer());

    assert.deepEqual(progress.series.since, new Date("2026-10-02T09:00:00Z"));
    assert.deepEqual(
      progress.series.points.map((p) => [
        p.end.toISOString(),
        p.solid,
        p.right,
      ]),
      [
        ["2026-12-07T12:00:00.000Z", 3, 0.8],
        ["2026-12-08T12:00:00.000Z", 4, null],
      ],
    );
    assert.equal(progress.series.solidChange, 2);
    assert.deepEqual(progress.series.before, {
      right: null,
      speedMs: null,
      tooSlow: null,
    });
    assert.deepEqual(progress.coverage, [
      { tier: 1, size: 40, seen: 12, solid: 4 },
    ]);
  });

  it("reads an account with no rounds and ALL TIME's empty change", () => {
    const progress = read(
      answer({
        since: null,
        firstWeek: true,
        points: [],
        solidChange: null,
        before: null,
      }),
    );

    assert.equal(progress.series.since, null);
    assert.equal(progress.series.before, null);
    assert.deepEqual(progress.series.points, []);
  });

  it("is null for anything else", () => {
    assert.equal(progressFromJson(null), null);
    assert.equal(progressFromJson({ series: answer().series }), null);
    assert.equal(progressFromJson(answer({ since: "soon" })), null);
    assert.equal(progressFromJson(answer({ points: [{ end: "x" }] })), null);
    assert.equal(progressFromJson(answer({ window: { right: "80%" } })), null);
    assert.equal(
      progressFromJson({ ...answer(), coverage: [{ tier: 1 }] }),
      null,
    );
  });
});

describe("progressFromJson with premium parts locked", () => {
  it("reads that they are, and leaves it out from a server that doesn't say", () => {
    assert.equal(read({ ...answer(), locked: true }).locked, true);
    assert.equal("locked" in read(answer()), false);
  });
});
