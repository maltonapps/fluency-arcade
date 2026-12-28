/**
 * Unit tests for the language game pages (`/learn/korean/dance-off`): which
 * pages there are, their addresses, and Ticket office's sample prompts.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { graphemes } from "@fluency-arcade/core/lib/graphemes";
import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";

import {
  learnGameAlternates,
  learnGameFor,
  learnGameParams,
  learnGamePath,
  learnGamePaths,
  learnGames,
  pageSample,
  penSample,
  soupSamples,
  ticketSamples,
} from "./learnGamePage.ts";
import { learnCourses } from "./learnPage.ts";

const pack = await loadPack("ko-en");
const englishForKorean = getPackShell("en-ko").meta;

describe("learnGames", () => {
  it("is Wordbies, every ARCADE minigame the pack deals, Letter soup, Red pen and Road signs, in the ARCADE page's order", () => {
    assert.deepEqual(learnGames(pack), [
      "wordbies",
      "typing-race",
      "listening",
      "numbers",
      "letter-soup",
      "red-pen",
      "road-signs",
    ]);
  });

  it("leaves out a game the pack can't deal", () => {
    const fewWords = { ...pack, words: pack.words.slice(0, 2) };

    assert.deepEqual(learnGames(fewWords), [
      "wordbies",
      "typing-race",
      "numbers",
      "letter-soup",
      "red-pen",
      "road-signs",
    ]);
  });
});

describe("learnGamePath", () => {
  it("is the language page's path and the game's slug", () => {
    assert.equal(
      learnGamePath(pack.meta, "listening"),
      "/learn/korean/dance-off",
    );
    assert.equal(
      learnGamePath(getPackShell("es-en").meta, "typing-race"),
      "/learn/spanish/avalanche-run",
    );
    assert.equal(
      learnGamePath(englishForKorean, "typing-race"),
      "/learn/english-for-korean-speakers/avalanche-run",
    );
  });
});

describe("learnGameAlternates", () => {
  it("is none for a course no other course teaches in another language", async () => {
    assert.equal(await learnGameAlternates(pack.meta, "listening"), undefined);
  });

  it("names the English courses' game pages by their base language", async () => {
    assert.deepEqual(await learnGameAlternates(englishForKorean, "listening"), {
      ko: "/learn/english-for-korean-speakers/dance-off",
      es: "/learn/english-for-spanish-speakers/dance-off",
      fr: "/learn/english-for-french-speakers/dance-off",
      pl: "/learn/english-for-polish-speakers/dance-off",
      ja: "/learn/english-for-japanese-speakers/dance-off",
      de: "/learn/english-for-german-speakers/dance-off",
      zh: "/learn/english-for-chinese-speakers/dance-off",
    });
  });
});

describe("learnGameParams and learnGamePaths", () => {
  it("give one page per pack and game it deals, for the build and the sitemap", async () => {
    const params = await learnGameParams();
    const paths = await learnGamePaths();

    const packs = await Promise.all(learnCourses().map((p) => loadPack(p.id)));

    assert.equal(
      params.length,
      packs.reduce((n, p) => n + learnGames(p).length, 0),
    );
    assert.ok(
      params.some(
        (p) =>
          p.language === "english-for-korean-speakers" &&
          p.game === "avalanche-run",
      ),
    );
    assert.equal(
      new Set(paths).size,
      paths.length,
      "no two game pages share a path",
    );
    assert.deepEqual(params.slice(0, 4), [
      { language: "korean", game: "wordbies" },
      { language: "korean", game: "avalanche-run" },
      { language: "korean", game: "dance-off" },
      { language: "korean", game: "ticket-office" },
    ]);
    assert.deepEqual(
      paths,
      params.map((p) => `/learn/${p.language}/${p.game}`),
    );
  });
});

describe("learnGameFor", () => {
  it("finds the pack and the game a page's slugs name", async () => {
    const found = await learnGameFor("spanish", "ticket-office");

    assert.ok(found);
    assert.equal(found.pack.meta.id, "es-en");
    assert.equal(found.game, "numbers");
    assert.equal(
      (await learnGameFor("english-for-korean-speakers", "dance-off"))?.pack
        .meta.id,
      "en-ko",
    );
  });

  it("is null for an unknown language or game, or a game with no page", async () => {
    assert.equal(await learnGameFor("klingon", "dance-off"), null);
    assert.equal(await learnGameFor("korean", "nope"), null);
    assert.equal(await learnGameFor("korean", "word-strike"), null);
  });
});

describe("ticketSamples", () => {
  const samples = ticketSamples(pack);

  it("shows a few prompts as the traveller says them, in the pack's language, with the ticket's answer", () => {
    assert.equal(samples.length, 6);

    for (const s of samples) {
      assert.equal(s.prompt.lang, "ko");
      assert.ok(s.prompt.text.length > 0);
      assert.match(s.answer, /^[\d:/]+$/);
    }
  });

  it("is the same every time, so the page is stable between builds", () => {
    assert.deepEqual(ticketSamples(pack), samples);
  });

  it("gives each sample its own id", () => {
    assert.equal(new Set(samples.map((s) => s.id)).size, samples.length);
  });
});

describe("soupSamples", () => {
  it("shows three clues, each a meaning and the word EASY's pot hides for it", () => {
    const samples = soupSamples(pack);

    assert.equal(samples.length, 3);

    for (const s of samples) {
      assert.equal(s.word.lang, "ko");
      assert.equal(s.meaning.lang, "en");
      assert.ok(graphemes(s.word.text).length <= 5);
      assert.doesNotMatch(s.word.text, /[\s(]/);
    }
  });

  it("names each word once", () => {
    const words = soupSamples(pack).map((s) => s.word.text);

    assert.equal(new Set(words).size, 3);
  });
});

describe("penSample", () => {
  it("is one wrong sentence, with its meaning and the right form of its wrong word", () => {
    const sample = penSample(pack);

    assert.ok(sample);
    assert.equal(sample.sentence.lang, "ko");
    assert.equal(sample.meaning.lang, "en");
    assert.equal(sample.sentence.text, sample.pen.tiles.join(" "));
    assert.notEqual(
      sample.pen.tiles[sample.pen.wrong.index],
      sample.pen.wrong.right,
    );
  });

  it("is the same on every build", () => {
    assert.deepEqual(penSample(pack), penSample(pack));
  });
});

describe("pageSample", () => {
  it("shows a game's own items where it has any, and words by difficulty for the rest", async () => {
    const own: Partial<Record<string, string>> = {
      numbers: "tickets",
      "letter-soup": "soup",
      "red-pen": "pen",
      "road-signs": "signs",
    };

    for (const course of learnCourses()) {
      const coursePack = await loadPack(course.id);

      for (const game of learnGames(coursePack)) {
        assert.equal(
          pageSample(coursePack, game).kind,
          own[game] ?? "words",
          `${course.id} ${game}`,
        );
      }
    }
  });
});
