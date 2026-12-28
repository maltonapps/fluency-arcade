/**
 * Unit tests for Multiple choice's options and draw, run against the real packs.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RULES } from "../../../config/game.ts";
import { editDistance } from "../../../lib/editDistance.ts";
import { isAcceptedAnswer, normalizeAnswer } from "../../../lib/matching.ts";
import { seededRandom } from "../../../lib/random.ts";
import { askableWords, listPacks, loadPack } from "../../../packs/index.ts";
import type { LanguagePack, WordItem } from "../../../packs/types.ts";
import type { Direction } from "../../types.ts";
import {
  acceptedBases,
  acceptedTargets,
} from "../word-strike/wordStrikeRounds.ts";
import {
  buildChoiceRound,
  choiceRound,
  choicesRead,
  distractors,
  multipleChoiceRules,
  startChoiceDraw,
  startChoicePracticeDraw,
} from "./multipleChoiceRounds.ts";

const DIRECTIONS: Direction[] = ["toTarget", "toBase"];
/** The edit distance between two texts' code points. */
const distance = (a: string, b: string) =>
  editDistance(Array.from(a), Array.from(b));
const packs = await Promise.all(listPacks().map((m) => loadPack(m.id)));

function checkRound(
  pack: LanguagePack,
  word: WordItem,
  direction: Direction,
  random: (() => number) | null,
) {
  const round = choiceRound(pack, word, direction, random, () => true);
  const options = round.options ?? [];
  const lang = round.answerLang.code;
  const label = `${pack.meta.id} ${word.id} ${direction}`;

  assert.equal(options.length, RULES.choiceOptions, label);
  const keys = options.map((o) => normalizeAnswer(o, pack.matching, lang));

  assert.equal(
    new Set(keys).size,
    options.length,
    `${label}: duplicate option`,
  );
  const right = options.filter((o) =>
    isAcceptedAnswer(o, round.accepted, pack.matching, lang),
  );

  assert.deepEqual(
    right,
    [round.reveal.text],
    `${label}: a second right option`,
  );
}

/** How many of a pack's words are checked shuffled too: shuffling every word took most of `pnpm test` (#1506). */
const SHUFFLED_WORDS = 50;

/** `count` of the items, evenly spaced, the first and last included; all of them when there are no more. */
const evenlySpaced = <T,>(items: readonly T[], count: number): T[] =>
  items.length <= count
    ? [...items]
    : Array.from(
        { length: count },
        (_, i) => items[Math.round((i * (items.length - 1)) / (count - 1))],
      );

/** Checks every askable word both ways in the pack's order, and a sample shuffled twice, by a seed so a failure repeats. */
function checkPack(pack: LanguagePack) {
  const words = askableWords(pack);

  for (const direction of DIRECTIONS) {
    for (const word of words) {
      checkRound(pack, word, direction, null);
    }

    for (const word of evenlySpaced(words, SHUFFLED_WORDS)) {
      const random = seededRandom(`${word.id} ${direction}`);

      checkRound(pack, word, direction, random);
      checkRound(pack, word, direction, random);
    }
  }
}

describe("evenlySpaced", () => {
  it("takes the first, the last and the items evenly between", () => {
    const items = Array.from({ length: 101 }, (_, i) => i);

    assert.deepEqual(evenlySpaced(items, 5), [0, 25, 50, 75, 100]);
    assert.equal(new Set(evenlySpaced(items, 50)).size, 50);
  });

  it("takes every item when there are no more than asked for", () => {
    assert.deepEqual(evenlySpaced([1, 2, 3], 3), [1, 2, 3]);
    assert.deepEqual(evenlySpaced([1, 2], 3), [1, 2]);
  });
});

describe("choiceRound", () => {
  for (const pack of packs) {
    it(`${pack.meta.id}: every word has distinct options with exactly one right answer, both ways`, () => {
      checkPack(pack);
    });
  }

  it("fails that check for one ambiguous word, outside the shuffled sample too", () => {
    const words = Array.from({ length: 120 }, (_, i): WordItem => ({
      kind: "word",
      wordType: "noun",
      id: `w${String(i)}`,
      tier: 1,
      target: `target ${String(i)}`,
      base: [`meaning ${String(i)}`],
    }));
    const pack: LanguagePack = { ...packs[0], words };
    const vague = words[60];

    assert.ok(!evenlySpaced(words, SHUFFLED_WORDS).includes(vague));
    checkPack(pack);

    // It also means what every other word means, so no wrong option is left.
    const ambiguous = { ...vague, base: words.flatMap((w) => w.base) };

    assert.throws(() => {
      checkPack({
        ...pack,
        words: words.map((w) => (w === vague ? ambiguous : w)),
      });
    }, /w60 to(Target|Base)/);
  });
});

describe("buildChoiceRound", () => {
  it("asks the shown item in the direction given", () => {
    const pack = packs[0];
    const word = askableWords(pack)[0];
    const toTarget = buildChoiceRound(pack, word, "toTarget", false);

    assert.equal(toTarget.promptKind, "toTarget");
    assert.equal(toTarget.prompt.text, word.base[0]);
    assert.equal(toTarget.reveal.text, word.target);
    const toBase = buildChoiceRound(pack, word, "toBase", false);

    assert.equal(toBase.promptKind, "toBase");
    assert.equal(toBase.prompt.text, word.target);
    assert.equal(toBase.reveal.text, word.base[0]);
    assert.equal(toBase.itemId, word.id);
  });

  it("keeps the pack's order when not shuffling, right option first", () => {
    const pack = packs[0];
    const round = buildChoiceRound(
      pack,
      askableWords(pack)[0],
      "toTarget",
      false,
    );

    assert.equal(round.options?.[0], round.reveal.text);
  });
});

describe("distractors", () => {
  const korean = packs.find((p) => p.meta.id === "ko-en");
  const frenchPack = packs.find((p) => p.meta.id === "fr-en");

  /** The target forms of a word's three wrong options, with nothing ruled out. */
  const lookAlikes = (pack: LanguagePack, target: string) => {
    const word = askableWords(pack).find((w) => w.target === target);

    assert.ok(word, target);

    return distractors(
      pack,
      word,
      3,
      Math.random,
      (w) => w.target,
      () => false,
    ).map((d) => d.target);
  };

  it("are the words that look most like the one asked, letter by letter", () => {
    assert.ok(korean && frenchPack);
    const dealt = new Set<string>();

    for (let i = 0; i < 30; i++) {
      for (const target of lookAlikes(korean, "사다")) {
        dealt.add(target);
        // One jamo apart: a Hangul syllable counts as its letters.
        assert.equal(
          distance(target.normalize("NFD"), "사다".normalize("NFD")),
          1,
          target,
        );
      }
    }

    assert.ok(dealt.has("서다") && dealt.has("살다"), [...dealt].join(" "));
    // Its article left out, as the pack's matching leaves it out: le feu, la peur.
    const french = lookAlikes(frenchPack, "peu");

    assert.ok(
      french.every((t) => distance(t.split(" ").at(-1) ?? t, "peu") === 1),
      french.join(" "),
    );
  });

  it("deal a word different look-alikes, not always the same three", () => {
    assert.ok(korean);
    const dealt = new Set(
      Array.from({ length: 20 }, () =>
        lookAlikes(korean, "사다").sort().join(),
      ),
    );

    assert.ok(dealt.size > 1, [...dealt].join(" | "));
  });

  /** A pack of only these words, ids w0, w1, ... in order. */
  const packOf = (
    pack: LanguagePack,
    words: {
      target: string;
      tier: 1 | 2 | 3;
      reading?: string;
      wordType?: WordItem["wordType"];
    }[],
  ): LanguagePack => ({
    ...pack,
    words: words.map((w, i) => ({
      kind: "word",
      wordType: "noun",
      id: `w${String(i)}`,
      base: [`meaning ${String(i)}`],
      ...w,
    })),
  });

  it("go by a word's reading where it has one, its clarifier left out", () => {
    const japanese = packs.find((p) => p.meta.id === "ja-en");

    assert.ok(japanese);
    const small = packOf(japanese, [
      { target: "猫", reading: "ねこ", tier: 1 },
      { target: "根子", reading: "ねご", tier: 1 },
      { target: "ねこ (cat)", tier: 1 },
      { target: "猫背", reading: "ねこぜ", tier: 1 },
      { target: "かいだん", tier: 1 },
      { target: "でんしゃ", tier: 1 },
    ]);
    const [cat] = askableWords(small);
    const found = distractors(
      small,
      cat,
      3,
      Math.random,
      (w) => w.id,
      () => false,
    );

    assert.deepEqual(found.map((d) => d.id).sort(), ["w1", "w2", "w3"]);
  });

  it("break a tie by the nearest tier", () => {
    assert.ok(korean);
    const small = packOf(korean, [
      { target: "사다", tier: 1 },
      { target: "가다", tier: 3 },
      { target: "자다", tier: 2 },
      { target: "타다", tier: 1 },
      { target: "차다", tier: 3 },
      { target: "파다", tier: 1 },
    ]);
    const [buy] = askableWords(small);

    for (let i = 0; i < 10; i++) {
      assert.deepEqual(
        distractors(
          small,
          buy,
          3,
          Math.random,
          (w) => w.target,
          () => false,
        )
          .map((d) => d.target)
          .sort(),
        ["자다", "타다", "파다"],
      );
    }
  });

  it("check only the candidates they reach, not the whole pack", () => {
    const pack = packs[0];
    let checked = 0;

    distractors(
      pack,
      askableWords(pack)[0],
      3,
      Math.random,
      (w) => w.target,
      () => {
        checked += 1;

        return false;
      },
    );

    assert.ok(checked < 20, `checked ${checked} candidates`);
  });

  it("go to nearby tiers when the tier is too small", () => {
    const pack = packs[0];
    const only = askableWords(pack)
      .filter((w) => w.tier === 1)
      .slice(0, 2);
    const small = {
      ...pack,
      words: pack.words.map((w) =>
        w.tier === 1 && !only.includes(w) ? { ...w, tier: 2 as const } : w,
      ),
    };
    const found = distractors(
      small,
      only[0],
      3,
      Math.random,
      (w) => w.target,
      () => false,
    );

    assert.equal(found.length, 3);
    assert.ok(found.some((d) => d.tier === 2));
  });

  const isVerb = (w: WordItem) => w.wordType === "verb";

  it("give a verb only verbs and any other word none, both ways, in a tagged pack", () => {
    assert.ok(korean);

    for (const word of askableWords(korean)) {
      assert.ok(word.wordType, `${word.id} has no word type`);

      for (const direction of DIRECTIONS) {
        const toTarget = direction === "toTarget";
        const accepted = toTarget
          ? acceptedTargets(korean, word.base[0])
          : acceptedBases(korean, word);
        const lang = toTarget ? korean.meta.target : korean.meta.base;
        const wrong = distractors(
          korean,
          word,
          RULES.choiceOptions - 1,
          Math.random,
          (w) => (toTarget ? w.target : w.base[0]),
          (text) =>
            isAcceptedAnswer(text, accepted, korean.matching, lang.code),
        );

        assert.equal(wrong.length, RULES.choiceOptions - 1, word.id);
        assert.ok(
          wrong.every((w) => isVerb(w) === isVerb(word)),
          `${word.id} (${word.wordType}) ${direction}: ${wrong
            .map((w) => `${w.target} ${w.wordType}`)
            .join(", ")}`,
        );
      }
    }
  });

  it("let nouns, adjectives and other words mix", () => {
    assert.ok(korean);
    const small = packOf(korean, [
      { target: "사과", tier: 1, wordType: "noun" },
      { target: "사다", tier: 1, wordType: "verb" },
      { target: "싸다", tier: 1, wordType: "adjective" },
      { target: "사자", tier: 1, wordType: "noun" },
      { target: "사이", tier: 1, wordType: "other" },
    ]);
    const [apple] = askableWords(small);

    assert.deepEqual(
      distractors(
        small,
        apple,
        3,
        Math.random,
        (w) => w.target,
        () => false,
      )
        .map((d) => d.target)
        .sort(),
      ["사이", "사자", "싸다"],
    );
  });

  it("fill up with the other words when too few fit", () => {
    assert.ok(korean);
    const small = packOf(korean, [
      { target: "사다", tier: 1, wordType: "verb" },
      { target: "자다", tier: 1, wordType: "verb" },
      { target: "사과", tier: 1, wordType: "noun" },
      { target: "의자", tier: 1, wordType: "noun" },
      { target: "학교", tier: 1, wordType: "noun" },
    ]);
    const [buy] = askableWords(small);
    const found = distractors(
      small,
      buy,
      3,
      Math.random,
      (w) => w.target,
      () => false,
    );

    assert.equal(found.length, 3);
    // The one other verb first, then the nouns closest to it.
    assert.deepEqual(
      found.map((d) => d.target),
      ["자다", "사과", found[2].target],
    );
  });

  it("deal an untagged pack's words by look alone", () => {
    assert.ok(korean);
    const small = packOf(korean, [
      { target: "사다", tier: 1 },
      { target: "사과", tier: 1 },
      { target: "자다", tier: 1 },
      { target: "의자", tier: 1 },
      { target: "학교", tier: 1 },
    ]);
    const [buy] = askableWords(small);

    assert.deepEqual(
      distractors(
        small,
        buy,
        3,
        Math.random,
        (w) => w.target,
        () => false,
      )
        .map((d) => d.target)
        .sort(),
      ["사과", "의자", "자다"],
    );

    for (const word of askableWords(small)) {
      for (const direction of DIRECTIONS) {
        checkRound(small, word, direction, Math.random);
      }
    }
  });
});

describe("draws", () => {
  const pack = packs[0];

  it("never deals an item twice before the pool is used up, asking both ways over time", () => {
    const draw = startChoiceDraw(pack, {
      direction: "toTarget",
      difficulty: "easy",
    });
    const dealt = Array.from({ length: 40 }, () => draw.next());

    assert.equal(new Set(dealt.slice(0, 40).map((r) => r.itemId)).size, 40);
    assert.equal(new Set(dealt.map((r) => r.promptKind)).size, 2);
    assert.ok(dealt.every((r) => r.tier === 1));
  });

  it("works missed items in early", () => {
    const words = askableWords(pack).filter((w) => w.tier === 1);
    const missed = words.slice(0, 3).map((w) => w.id);
    const draw = startChoiceDraw(pack, {
      direction: "toTarget",
      difficulty: "easy",
    });

    draw.workIn(missed);
    const first = Array.from({ length: 9 }, () => draw.next().itemId);

    assert.ok(missed.every((id) => first.includes(id)));
  });

  it("deals only the missed items in a practice duel", () => {
    const ids = askableWords(pack)
      .slice(0, 5)
      .map((w) => w.id);
    const draw = startChoicePracticeDraw(pack, ids);
    const dealt = Array.from({ length: 5 }, () => draw.next().itemId);

    assert.deepEqual([...dealt].sort(), [...ids].sort());
  });
});

describe("readings in a choice round", () => {
  const word = (
    id: string,
    target: string,
    base: string[],
    reading?: string,
  ): WordItem => ({
    kind: "word",
    wordType: "noun",
    id,
    tier: 1,
    target,
    base,
    reading,
  });
  const cat = word("cat", "猫", ["cat"], "ねこ");
  const kana = [
    word("dog", "犬", ["dog"], "いぬ"),
    word("this", "これ", ["this"]),
    word("book", "本", ["book"], "ほん"),
  ];
  const pack: LanguagePack = { ...packs[0], words: [cat, ...kana] };

  it("gives each target-language option its reading, none for a kana-only one", () => {
    const round = buildChoiceRound(pack, cat, "toTarget", false);

    assert.deepEqual(round.readings, {
      猫: "ねこ",
      犬: "いぬ",
      本: "ほん",
    });
    assert.equal(round.reveal.reading, "ねこ");
    assert.equal(round.prompt.reading, undefined);
  });

  it("puts the reading on a target-language prompt, with no option readings", () => {
    const round = buildChoiceRound(pack, cat, "toBase", false);

    assert.equal(round.readings, undefined);
    assert.equal(round.prompt.reading, "ねこ");
    assert.equal(round.reveal.reading, undefined);
  });
});

describe("Multiple choice's rules", () => {
  const es = packs.find((p) => p.meta.id === "es-en");

  assert.ok(es);
  const opts = { direction: "toBase", difficulty: "easy" } as const;

  it("samples the pack's first word asked to the target language, the same every time", () => {
    const sample = multipleChoiceRules.sampleRound(es, opts);

    assert.equal(multipleChoiceRules.id, "multiple-choice");
    assert.equal(sample.itemId, askableWords(es)[0].id);
    assert.equal(sample.promptKind, "toTarget");
    assert.deepEqual(multipleChoiceRules.sampleRound(es, opts), sample);
  });

  it("deals four options from the difficulty's tiers", () => {
    const draw = multipleChoiceRules.startDraw(es, opts);

    for (let i = 0; i < 30; i++) {
      const round = draw.next();

      assert.equal(round.tier, 1);
      assert.equal(round.options?.length, RULES.choiceOptions);
    }
  });
});

describe("choicesRead", () => {
  it("is true exactly when a pack's word picks answered in the target language can carry a reading (#1253)", () => {
    for (const pack of packs) {
      const read = askableWords(pack).some((w) => w.reading);

      assert.equal(choicesRead(pack, "toTarget"), read, pack.meta.id);
      assert.equal(choicesRead(pack, "toBase"), false, pack.meta.id);
    }
  });

  it("is true for Japanese answered in Japanese and false for Korean", () => {
    const by = (id: string) => packs.find((p) => p.meta.id === id);
    const ja = by("ja-en");
    const ko = by("ko-en");

    assert.ok(ja && ko);
    assert.equal(choicesRead(ja, "toTarget"), true);
    assert.equal(choicesRead(ko, "toTarget"), false);
  });
});
