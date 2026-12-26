/**
 * Unit tests for Typing race's text: the gap sentences a run deals (#1218),
 * and the words it falls back to, run against the real packs.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { graphemes } from "../../../lib/graphemes.ts";
import { withoutClarifier } from "../../../lib/matching.ts";
import { askableGaps, listPacks, loadPack } from "../../../packs/index.ts";
import { GAP_MARKER, type GapPrompt } from "../../../packs/types.ts";
import { offeredGrammar } from "../shared/grammarGaps.ts";
import {
  dealAhead,
  type RacePiece,
  racePool,
  startRaceDraw,
} from "./raceText.ts";

const packs = await Promise.all(listPacks().map((m) => loadPack(m.id)));
/** Packs with gap sentences; one without deals words (tested below). */
const sentencePacks = packs.filter((p) => askableGaps(p).length > 0);
const DIFFICULTIES = ["easy", "normal", "hard"] as const;
/** A guest's run deals a group's tier 1 sentences: at least this many, so they don't come round too often. */
const GUEST_MIN = 15;
const length = (piece: RacePiece) => graphemes(piece.words.join("")).length;

describe("the text", () => {
  it("is each gap sentence with its gap filled in, split into words", () => {
    for (const pack of sentencePacks) {
      const pool = DIFFICULTIES.flatMap((difficulty) =>
        racePool(pack, { difficulty }),
      );

      assert.equal(pool.length, askableGaps(pack).length, pack.meta.id);

      for (const piece of pool) {
        const gap = pack.gaps.find((g) => g.id === piece.promptId);

        assert.ok(gap);
        assert.equal(piece.itemId, gap.tests);
        assert.equal(
          piece.words.join(" "),
          gap.sentence.replace(GAP_MARKER, gap.answer).replace(/\s+/gu, " "),
        );
        assert.ok(piece.words.every((w) => w.length > 0 && !/\s/u.test(w)));
        assert.equal(piece.translation, gap.translation);
      }
    }
  });

  it("knows the words of a sentence written without spaces, in every Japanese and Chinese one (#1375)", () => {
    const tilesOf = (packId: string) =>
      sentencePacks
        .filter((p) => p.meta.id === packId)
        .flatMap((pack) =>
          DIFFICULTIES.flatMap((difficulty) => racePool(pack, { difficulty })),
        );

    for (const packId of ["ja-en", "zh-en"]) {
      const pool = tilesOf(packId);

      assert.ok(pool.length > 0);

      for (const { promptId, words, tiles } of pool) {
        assert.ok(tiles && tiles.length > 1, promptId);
        // Typed as one word, as it is written.
        assert.deepEqual(words, [tiles.join("")], promptId);
      }
    }

    assert.ok(tilesOf("es-en").every((piece) => piece.tiles === undefined));
  });

  it("splits the sentences into three equal groups by length (#1249): EASY the shortest, HARD the longest", () => {
    for (const pack of sentencePacks) {
      const [easy, normal, hard] = DIFFICULTIES.map((difficulty) =>
        racePool(pack, { difficulty }).map(length),
      );
      const ids = DIFFICULTIES.flatMap((difficulty) =>
        racePool(pack, { difficulty }).map((p) => p.promptId),
      );

      assert.equal(new Set(ids).size, ids.length, pack.meta.id);
      assert.ok(
        Math.max(easy.length, normal.length, hard.length) -
          Math.min(easy.length, normal.length, hard.length) <=
          1,
        pack.meta.id,
      );
      assert.ok(Math.max(...easy) <= Math.min(...normal), pack.meta.id);
      assert.ok(Math.max(...normal) <= Math.min(...hard), pack.meta.id);
    }
  });

  it("counts a sentence's length in letters without its spaces", () => {
    const pack = sentencePacks[0];
    const gap = (id: string, sentence: string): GapPrompt => ({
      ...askableGaps(pack)[0],
      id,
      sentence,
      answer: "",
    });
    // Fewer letters but more spaces: the spaces don't count.
    const spaced = gap("spaced", `가 나 다 라${GAP_MARKER}`);
    const tight = gap("tight", `가나다라마${GAP_MARKER}`);
    const one = {
      ...pack,
      gaps: [tight, spaced, gap("long", `가나다라마바사${GAP_MARKER}`)],
    };

    assert.deepEqual(
      DIFFICULTIES.map((difficulty) =>
        racePool(one, { difficulty }).map((p) => p.promptId),
      ),
      [["spaced"], ["tight"], ["long"]],
    );
  });

  it("deals an arcade run's sentences (#1247) from the difficulty's group, Wordbook items' first", () => {
    const ko = packs.find((p) => p.meta.id === "ko-en");

    assert.ok(ko);

    for (const difficulty of DIFFICULTIES) {
      const group = new Set(
        racePool(ko, { difficulty }).map((p) => p.promptId),
      );
      const book: string[] = [
        ...new Set(
          askableGaps(ko)
            .filter((g) => group.has(g.id))
            .map((g) => g.tests),
        ),
      ].slice(-5);
      const pool = racePool(ko, { difficulty, arcade: { book, level: 1 } });
      const own = pool.filter((piece) => book.includes(piece.itemId));

      assert.ok(own.length > 0);
      assert.deepEqual(pool.slice(0, own.length), own);
      assert.ok(pool.length <= 40);
      assert.ok(pool.every((p) => group.has(p.promptId)));
    }
  });

  it("leaves a guest enough of its group's sentences in every pack, at every difficulty", () => {
    for (const pack of sentencePacks) {
      for (const difficulty of DIFFICULTIES) {
        const pool = racePool(pack, {
          difficulty,
          arcade: { book: null, level: 1 },
        });

        assert.ok(pool.length >= GUEST_MIN, `${pack.meta.id} ${difficulty}`);
      }
    }
  });

  it("deals only a grammar point's sentences with one (#1005), at every difficulty", () => {
    // English for Korean speakers has no grammar points yet.
    const withGrammar = sentencePacks.filter(
      (pack) => offeredGrammar(pack).length > 0,
    );

    assert.ok(withGrammar.length > 0);

    for (const pack of withGrammar) {
      for (const point of offeredGrammar(pack)) {
        for (const difficulty of ["easy", "normal", "hard"] as const) {
          const pool = racePool(pack, {
            difficulty,
            grammar: point.id,
            arcade: { book: [], level: 1 },
          });

          assert.ok(pool.length >= 5, point.id);
          assert.ok(
            pool.every((piece) => piece.itemId === point.id),
            point.id,
          );
        }
      }
    }
  });

  it("falls back to every word when the difficulty has no sentences", () => {
    for (const source of packs) {
      const pack = { ...source, gaps: [] };
      const pool = racePool(pack, { difficulty: "easy" });

      assert.ok(pool.length > 0, pack.meta.id);

      for (const piece of pool) {
        const word = pack.words.find((w) => w.id === piece.itemId);

        assert.ok(word, piece.itemId);
        assert.equal(piece.promptId, word.id);
        assert.equal(piece.words.join(" "), withoutClarifier(word.target));
        assert.ok(!word.retired);
      }
    }
  });

  it("leaves a fallback word's context out of what is typed", async () => {
    const pack = { ...(await loadPack("en-ko")), gaps: [] };
    const bat = pack.words.find((w) => w.target === "bat (animal)");

    assert.ok(bat);
    assert.deepEqual(
      racePool(pack, { difficulty: "hard" }).find((p) => p.itemId === bat.id)
        ?.words,
      ["bat"],
    );
  });
});

describe("the draw", () => {
  it("never deals the same piece twice in a row, endlessly", () => {
    const pack = packs[0];
    const draw = startRaceDraw(racePool(pack, { difficulty: "easy" }));
    let last = "";

    for (let i = 0; i < 500; i++) {
      const piece = draw.next();

      assert.notEqual(piece.promptId, last);
      last = piece.promptId;
    }
  });

  it("works missed items in early", () => {
    const pack = packs[0];
    const pool = racePool(pack, { difficulty: "hard" });
    // Items with one sentence each, so each block of the weave deals a different one.
    const missed = pool
      .map((p) => p.itemId)
      .filter((id, _, ids) => ids.indexOf(id) === ids.lastIndexOf(id))
      .slice(-3);
    const draw = startRaceDraw(pool);

    assert.equal(missed.length, 3);
    draw.workIn(missed);
    const first = Array.from({ length: 9 }, () => draw.next().itemId);

    assert.ok(missed.every((id) => first.includes(id)));
  });

  it("deals pieces until enough words are ahead", () => {
    const draw = startRaceDraw(racePool(packs[0], { difficulty: "hard" }));
    const pieces = dealAhead(draw, 30);
    const words = pieces.flatMap((p) => p.words).length;

    assert.ok(words >= 30);
    assert.ok(words - (pieces.at(-1)?.words.length ?? 0) < 30);
    assert.deepEqual(dealAhead(draw, 0), []);
  });
});
