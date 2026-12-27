/**
 * Unit tests for Wordbies' draw (#785): Word Strike's rounds from the
 * arcade's words (#1247), a set every three waves.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isRightAnswer } from "../../game/answer.ts";
import { promptCards } from "../../game/minigames/word-strike/wordStrikeRounds.ts";
import { askableWords, findItem, loadPack } from "../../packs/index.ts";
import { startWordbiesDraw } from "./wordbiesDraw.ts";

const es = await loadPack("es-en");
const opts = { direction: "toTarget", difficulty: "easy" } as const;
/**
 * 20 tier 1 words, two sets of 10, no two on one prompt card: words that
 * share a meaning share a card, so a set with such a pair deals only 9.
 */
const twoSets = {
  ...es,
  words: promptCards(es, opts, askableWords(es))
    .map(([word]) => word)
    .filter((w) => w.tier === 1)
    .slice(0, 20),
};
const tierOf = (itemId: string) => {
  const item = findItem(es, itemId);

  return item?.kind === "word" ? item.tier : 0;
};

describe("startWordbiesDraw", () => {
  const deal = (draw: { next: () => { itemId: string } }, n: number) =>
    Array.from({ length: n }, () => draw.next().itemId);

  it("deals an account's Wordbook words of any tier, even at EASY", () => {
    const book = askableWords(es)
      .filter((w) => w.tier === 3)
      .slice(0, 30)
      .map((w) => w.id);
    const draw = startWordbiesDraw(es, {
      ...opts,
      arcade: { book, level: 1 },
    });

    assert.ok(deal(draw, 80).some((id) => tierOf(id) === 3));
  });

  it("keeps one set for three waves, then draws the next without the words already dealt", () => {
    const draw = startWordbiesDraw(twoSets, {
      ...opts,
      arcade: { book: [], level: 1 },
    });
    const first = deal(draw, 20);

    draw.atWave(2);
    draw.atWave(3);
    // Told the same wave again, as each beat of the clock does.
    draw.atWave(3);
    first.push(...deal(draw, 20));
    // A new account's set is its 10 new words, all three waves.
    assert.equal(new Set(first).size, 10);

    draw.atWave(4);
    const next = new Set(deal(draw, 20));

    assert.equal(next.size, 10);
    assert.ok([...next].every((id) => !first.includes(id)));
  });

  it("starts the run's words again once every one has been dealt", () => {
    // Tier 2 words as well, which a guest's run must not go on to.
    const tier2 = askableWords(es).filter((w) => w.tier === 2);
    const pack = { ...es, words: [...twoSets.words, ...tier2] };
    const draw = startWordbiesDraw(pack, {
      ...opts,
      arcade: { book: null, level: 1 },
    });

    deal(draw, twoSets.words.length * 4);
    draw.atWave(4);
    assert.equal(tierOf(draw.next().itemId), 1);
  });

  it("outside the arcade, a new wave carries on through the tier list's draw", () => {
    const draw = startWordbiesDraw(es, opts);
    // One pass through the tier list deals each prompt card once.
    const half = Math.floor(promptCards(es, opts).length / 2);
    const dealt = Array.from({ length: half }, () => draw.next().promptId);

    draw.atWave(2);
    dealt.push(...Array.from({ length: half }, () => draw.next().promptId));

    assert.equal(new Set(dealt).size, dealt.length);
  });
});

describe("startWordbiesDraw with PICK", () => {
  for (const direction of ["toTarget", "toBase"] as const) {
    it(`${direction}: each Wordbie carries four answers in the answer language, its own right and three other words' wrong`, () => {
      const draw = startWordbiesDraw(es, {
        direction,
        difficulty: "hard",
        answerBy: "pick",
      });
      const shown = new Set(
        askableWords(es).flatMap((w) =>
          direction === "toTarget" ? [w.target] : [w.base[0]],
        ),
      );

      for (let i = 0; i < 40; i++) {
        const round = draw.next();
        const options = round.options ?? [];

        assert.equal(options.length, 4, round.promptId);
        assert.ok(
          options.every((o) => shown.has(o)),
          options.join(", "),
        );
        assert.equal(
          options.filter((o) => isRightAnswer(es, round, o)).length,
          1,
          round.promptId,
        );
      }
    });
  }

  it("deals no options when typed", () => {
    assert.equal(startWordbiesDraw(es, opts).next().options, undefined);
  });
});
