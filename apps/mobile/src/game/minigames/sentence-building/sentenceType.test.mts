/**
 * Unit tests for Sentence building's type on a desktop (#1537), with every
 * pack's sentences.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildableGaps,
  buildSentenceRound,
} from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import { MESSAGES } from "@fluency-arcade/core/i18n/messages";
import { listPacks, loadPack } from "@fluency-arcade/core/packs/index";

import { LEAST_FONT } from "../../../lib/fitStep.ts";
import { pixelWidth } from "../../../lib/pickFont.ts";
import { wideSize } from "../../../lib/wideSize.ts";
import {
  bankFont,
  builtFont,
  flowRows,
  sentenceSizes,
} from "./sentenceType.ts";

/** A duel's desktop sizes in a window known to have them. */
const duelIn = (width: number, height: number) =>
  wideSize(width, height, "duel") ?? assert.fail("too narrow");

describe("flowRows", () => {
  it("counts the rows boxes wrap to, their gaps between them alone", () => {
    assert.equal(flowRows([40, 50], 10, 100), 1);
    assert.equal(flowRows([40, 51], 10, 100), 2);
    assert.equal(flowRows([], 10, 100), 0);
  });

  it("gives a box wider than the room a row of its own", () => {
    assert.equal(flowRows([20, 300, 20], 10, 100), 3);
  });
});

const WINDOWS = [
  duelIn(600, 800),
  duelIn(620, 800),
  duelIn(768, 1024),
  duelIn(1024, 768),
  duelIn(1280, 800),
];

/** Every pack's sentences as rounds. */
const rounds = (
  await Promise.all(listPacks().map(({ id }) => loadPack(id)))
).flatMap((pack) =>
  buildableGaps(pack).map((gap) => buildSentenceRound(pack, gap, false)),
);

describe("a desktop's word bank", () => {
  it("keeps a short sentence's words at the website's 24", () => {
    const words = ["the", "house", "is", "big"];

    assert.equal(bankFont(words, duelIn(1280, 800)).font, 24);
  });

  it("fits every pack's longest sentence in the strip, CHECK's room with it", () => {
    for (const { options = [], promptId } of rounds) {
      for (const window of WINDOWS) {
        const { font, height } = bankFont(options, window);

        assert.ok(font >= LEAST_FONT);
        assert.ok(
          height <= sentenceSizes(window).bankHeight,
          `${promptId} is ${String(height)} high in ${String(window.inside)}`,
        );
      }
    }
  });

  it("holds room for CHECK in every interface language", async () => {
    const { checkWidth } = sentenceSizes(duelIn(1280, 800));

    for (const load of Object.values(MESSAGES)) {
      const { check } = (await load()).sentence;

      // Its letters at 22, 2 apart, inside its padding (18) and its edges (4).
      assert.ok(pixelWidth(check, 22, 2) + 2 * (18 + 4) <= checkWidth, check);
    }
  });
});

describe("a desktop's built sentence", () => {
  it("is the website's 43, and 40 on an upright tablet, while it has two lines at most", () => {
    const round = { edges: { start: "", end: "." } };

    assert.equal(builtFont(["The", "house"], round, duelIn(1280, 800)), 43);
    assert.equal(builtFont(["The", "house"], round, duelIn(768, 1024)), 40);
  });

  it("shrinks the longest sentences, but none under 11", () => {
    for (const round of rounds) {
      for (const window of WINDOWS) {
        assert.ok(builtFont(round.options ?? [], round, window) >= LEAST_FONT);
      }
    }

    const long = Array.from({ length: 12 }, () => "sentence");

    assert.ok(builtFont(long, {}, duelIn(1280, 800)) < 43);
  });
});
