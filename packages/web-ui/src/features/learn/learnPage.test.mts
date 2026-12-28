/**
 * Unit tests for the public language page's content: its slug and the
 * counts and samples it shows, all taken from the pack.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack, PackMeta } from "@fluency-arcade/core/packs/types";

import {
  learnAlternates,
  learnContent,
  learnLang,
  learnPath,
  learnPaths,
  learnSlug,
  packIdForSlug,
} from "./learnPage.ts";

const pack = await loadPack("ko-en");

/** The pack with its words and gaps cut down, to try the odd cases. */
const trimmed = (
  words: LanguagePack["words"],
  gaps: LanguagePack["gaps"] = [],
  grammar = pack.grammar,
): LanguagePack => ({
  ...pack,
  words,
  gaps,
  grammar,
});

const korean = getPackShell("ko-en").meta;
const englishForKorean = getPackShell("en-ko").meta;

/** A course as one added later would be: `meta` learned from `code`, under its own id. */
const learnedFrom = (meta: PackMeta, code: string): PackMeta => ({
  ...meta,
  id: `${meta.target.code}-${code}`,
  base: { ...meta.base, code },
});

describe("learnSlug", () => {
  it("is the target language's English name in lower case for a course learned from English", () => {
    assert.equal(learnSlug(korean), "korean");
  });

  it("names both languages in English for a course learned from another language", () => {
    assert.equal(learnSlug(englishForKorean), "english-for-korean-speakers");
    assert.equal(
      learnSlug(learnedFrom(englishForKorean, "ja")),
      "english-for-japanese-speakers",
    );
  });

  it("joins words with a hyphen and drops what a URL can't keep plainly", () => {
    const named = (name: string) => ({
      ...korean,
      target: { ...korean.target, name },
    });

    assert.equal(
      learnSlug(named("Brazilian Portuguese")),
      "brazilian-portuguese",
    );
    assert.equal(learnSlug(named("Chinese (Mandarin)")), "chinese-mandarin");
  });
});

describe("learnPath", () => {
  it("is the slug under /learn", () => {
    assert.equal(learnPath(korean), "/learn/korean");
    assert.equal(
      learnPath(englishForKorean),
      "/learn/english-for-korean-speakers",
    );
  });
});

describe("learnLang", () => {
  it("is the course's base language, the page's interface language", () => {
    assert.equal(learnLang(korean), "en");
    assert.equal(learnLang(englishForKorean), "ko");
  });
});

describe("packIdForSlug", () => {
  it("finds each pack by its slug", () => {
    assert.equal(packIdForSlug("korean"), "ko-en");
    assert.equal(packIdForSlug("spanish"), "es-en");
    assert.equal(packIdForSlug("french"), "fr-en");
    assert.equal(packIdForSlug("polish"), "pl-en");
    assert.equal(packIdForSlug("japanese"), "ja-en");
    assert.equal(packIdForSlug("chinese"), "zh-en");
    assert.equal(packIdForSlug("german"), "de-en");
    assert.equal(packIdForSlug("english-for-korean-speakers"), "en-ko");
  });

  it("is null for an unknown slug", () => {
    assert.equal(packIdForSlug("klingon"), null);
    assert.equal(packIdForSlug("ko-en"), null);
    assert.equal(packIdForSlug("english"), null);
  });
});

describe("learnPaths", () => {
  it("lists one page per course, none clashing, for the sitemap", () => {
    assert.deepEqual(learnPaths(), [
      "/learn/korean",
      "/learn/spanish",
      "/learn/french",
      "/learn/polish",
      "/learn/japanese",
      "/learn/chinese",
      "/learn/german",
      "/learn/english-for-korean-speakers",
      "/learn/english-for-spanish-speakers",
      "/learn/english-for-french-speakers",
      "/learn/english-for-polish-speakers",
      "/learn/english-for-japanese-speakers",
      "/learn/english-for-german-speakers",
      "/learn/english-for-chinese-speakers",
    ]);
  });
});

describe("learnAlternates", () => {
  it("is none for a course no other course teaches in another language", () => {
    assert.equal(learnAlternates(korean), undefined);
  });

  it("names the English courses by their base language", () => {
    assert.deepEqual(learnAlternates(englishForKorean), {
      ko: "/learn/english-for-korean-speakers",
      es: "/learn/english-for-spanish-speakers",
      fr: "/learn/english-for-french-speakers",
      pl: "/learn/english-for-polish-speakers",
      ja: "/learn/english-for-japanese-speakers",
      de: "/learn/english-for-german-speakers",
      zh: "/learn/english-for-chinese-speakers",
    });
  });

  it("names every course of the same target language's page by its base language", () => {
    const japanese = learnedFrom(englishForKorean, "ja");
    const courses = [korean, englishForKorean, japanese];

    assert.deepEqual(learnAlternates(englishForKorean, courses), {
      ko: "/learn/english-for-korean-speakers",
      ja: "/learn/english-for-japanese-speakers",
    });
    assert.deepEqual(
      learnAlternates(japanese, courses),
      learnAlternates(englishForKorean, courses),
    );
    assert.equal(learnAlternates(korean, courses), undefined);
  });
});

describe("learnContent", () => {
  const content = learnContent(pack);

  it("counts askable words and sentences, and grammar points that aren't retired", () => {
    assert.equal(
      content.counts.words,
      pack.words.filter((w) => !w.retired).length,
    );
    assert.ok(
      content.counts.sentences > 0 &&
        content.counts.sentences <= pack.gaps.length,
    );
    assert.equal(
      content.counts.grammar,
      pack.grammar.filter((g) => !g.retired).length,
    );
  });

  it("lists every minigame the pack supports, in the page's order", () => {
    assert.deepEqual(
      content.games.map((g) => g.id),
      [
        "word-strike",
        "gap-guard",
        "multiple-choice",
        "matching-pairs",
        "sentence-building",
      ],
    );
  });

  it("shows the first askable word in Word Strike, tagged with its languages", () => {
    const strike = content.games.find((g) => g.id === "word-strike");
    const first = pack.words.find((w) => !w.retired);

    assert.ok(strike?.id === "word-strike" && first);
    assert.deepEqual(
      [strike.word.text, strike.word.lang],
      [first.target, "ko"],
    );
    assert.deepEqual(
      [strike.meaning.text, strike.meaning.lang],
      [first.base[0], "en"],
    );
  });

  it("fills Gap Guard's sample with its answer, and puts the right choice first in Multiple choice", () => {
    const gap = content.games.find((g) => g.id === "gap-guard");

    assert.ok(gap?.id === "gap-guard");
    const sentence = gap.before.text + gap.answer.text + gap.after.text;

    assert.ok(
      pack.gaps.some((g) => g.sentence.replace("___", g.answer) === sentence),
    );
    const choice = content.games.find((g) => g.id === "multiple-choice");

    assert.ok(choice?.id === "multiple-choice");
    const first = pack.words.find((w) => !w.retired);

    assert.equal(choice.options[0].text, first?.base[0]);
    assert.equal(choice.options.length, 4);
    assert.equal(new Set(choice.options.map((o) => o.text)).size, 4);
  });

  it("shows three pairs as six tiles in Matching Pairs, with one pair picked", () => {
    const match = content.games.find((g) => g.id === "matching-pairs");

    assert.ok(match?.id === "matching-pairs");
    assert.equal(match.tiles.length, 6);
    assert.equal(match.tiles.filter((t) => t.picked).length, 2);
  });

  it("shows a whole buildable sentence in Sentence building", () => {
    const build = content.games.find((g) => g.id === "sentence-building");

    assert.ok(build?.id === "sentence-building");
    assert.ok(build.words.length >= 3);
  });

  it("leaves out a minigame the pack has nothing for", () => {
    const noGaps = learnContent(trimmed(pack.words));

    assert.deepEqual(
      noGaps.games.map((g) => g.id),
      ["word-strike", "multiple-choice", "matching-pairs"],
    );
    assert.equal(noGaps.counts.sentences, 0);
  });

  it("counts words per difficulty as a duel draws them, and samples four words new at that difficulty", () => {
    assert.deepEqual(
      content.difficulties.map((d) => d.difficulty),
      ["easy", "normal", "hard"],
    );
    const [easy, normal, hard] = content.difficulties;

    assert.ok(easy.count < normal.count && normal.count < hard.count);
    assert.equal(hard.count, content.counts.words);
    const tier2 = pack.words
      .filter((w) => !w.retired && w.tier === 2)
      .slice(0, 4);

    assert.deepEqual(
      normal.samples.map((s) => [s.id, s.word.text]),
      tier2.map((w) => [w.id, w.target]),
    );

    for (const d of content.difficulties) {
      assert.equal(d.samples.length, 4);
    }
  });

  it("is the same every time, so the page is stable between builds", () => {
    assert.deepEqual(learnContent(pack), content);
  });

  it("shows up to five grammar points, and none for a pack without them", () => {
    assert.equal(content.grammar.length, 5);
    assert.equal(content.grammar[0].form.text, pack.grammar[0].target);
    assert.deepEqual(learnContent(trimmed(pack.words, [], [])).grammar, []);
  });

  it("marks the grammar points a game offers, which the page makes buttons (#1031)", () => {
    assert.ok(content.grammar.every((g) => g.offered));

    const [first, ...rest] = pack.grammar;
    const few = learnContent(
      trimmed(
        pack.words,
        pack.gaps.filter((g) => g.tests !== first.id),
        [first, ...rest],
      ),
    );

    assert.equal(few.grammar[0].id, first.id);
    assert.equal(few.grammar[0].offered, false);
    assert.equal(few.grammar[1].offered, true);
  });

  it("skips retired words and grammar points", () => {
    const [first, ...rest] = pack.words;
    const content2 = learnContent(
      trimmed([{ ...first, retired: true }, ...rest], pack.gaps),
    );
    const strike = content2.games.find((g) => g.id === "word-strike");

    assert.ok(strike?.id === "word-strike");
    assert.notEqual(strike.word.text, first.target);
  });
});
